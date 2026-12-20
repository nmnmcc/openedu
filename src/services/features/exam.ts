import { Buffer } from "node:buffer";

import { Context, Data, Effect, Layer } from "effect";

import { AppContext } from "../context/index.js";
import { EducoderApi } from "../educoder-api/index.js";
import { type EducoderApiResponse, type FeatureWorkflow } from "./shared.js";

export const ExamProgramLanguageChoices = ["C", "C++", "Java", "Python"] as const;
export type ExamProgramLanguage = (typeof ExamProgramLanguageChoices)[number];

const ResultEvaluating = 1 as const;
const ResultPollIntervalMs = "1 seconds" as const;
const ResultPollMaxAttempts = 60 as const;

const encodeBase64 = (value: string) => Buffer.from(value, "utf8").toString("base64");
const decodeBase64 = (value: string) => Buffer.from(value, "base64").toString("utf8");

const decodeResultText = (value: string | null | undefined): string | null => {
  if (value === null || value === undefined) {
    return null;
  }

  if (/^[A-Za-z0-9+/=_-]+$/.test(value) && value.length >= 4) {
    try {
      const decoded = Buffer.from(value.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");

      if (!decoded.includes("\uFFFD")) {
        return decoded;
      }
    } catch {
      return value;
    }
  }

  return value;
};

export class AnswerInputError extends Data.TaggedError("AnswerInputError")<{
  readonly message: string;
}> {}

export class ExamAccessError extends Data.TaggedError("ExamAccessError")<{
  readonly status: number;
  readonly message: string;
}> {}

const makeExamRequest = (courseId: string, examId: number, login: string) => ({
  params: {
    examId,
  },
  query: {
    coursesId: courseId,
    categoryId: examId,
    login,
    zzud: login,
  },
});

const makeBeginCommitRequest = (examId: number, login: string) => ({
  params: {
    examId,
  },
  query: {
    id: examId,
    zzud: login,
  },
});

const makeCommitRequest = (examId: number, login: string, commitMethod: number) => ({
  params: {
    examId,
  },
  query: {
    zzud: login,
  },
  payload: {
    categoryId: examId,
    commit_method: commitMethod,
  },
});

type ExamChoiceView = {
  readonly id: number;
  readonly selected: boolean;
  readonly text?: string;
};

type ExamTextAnswerView = {
  readonly position: number;
  readonly text: string;
};

const formatChoices = (
  choices: ReadonlyArray<{
    readonly choice_id: number;
    readonly choice_position: number;
    readonly choice_text: string;
    readonly user_answer_boolean?: boolean | null | undefined;
  }>,
  includeContent: boolean,
) => {
  const formatted: Record<number, ExamChoiceView> = {};

  for (const choice of choices) {
    formatted[choice.choice_position] = includeContent
      ? {
          id: choice.choice_id,
          selected: choice.user_answer_boolean ?? false,
          text: choice.choice_text,
        }
      : {
          id: choice.choice_id,
          selected: choice.user_answer_boolean ?? false,
        };
  }

  return formatted;
};

const formatTextAnswers = (
  answers:
    | ReadonlyArray<
        | string
        | {
            readonly choice_id: number;
            readonly answer_text: string;
          }
      >
    | null
    | undefined,
) => {
  const formatted: Record<number, ExamTextAnswerView> = {};

  for (const [index, answer] of (answers ?? []).entries()) {
    if (typeof answer === "string") {
      formatted[index + 1] = {
        position: index + 1,
        text: answer,
      };
      continue;
    }

    formatted[answer.choice_id] = {
      position: answer.choice_id,
      text: answer.answer_text,
    };
  }

  return formatted;
};

type ListExamsInput = {
  readonly courseId: string;
  readonly page: number;
  readonly limit: number;
  readonly type: string;
  readonly login?: string | undefined;
};

type ExamInput = {
  readonly courseId: string;
  readonly examId: number;
  readonly login?: string | undefined;
};

type ShowExamInput = {
  readonly courseId: string;
  readonly examId: number;
  readonly login?: string | undefined;
  readonly withChoiceContent: boolean;
};

type ShowExamView = {
  readonly questions: ReadonlyArray<{
    readonly number: number;
    readonly id: number;
    readonly type: string;
    readonly typeId: number;
    readonly score: string;
    readonly blankCount: number | null;
    readonly answers: Record<number, ExamTextAnswerView>;
    readonly choices: Record<number, ExamChoiceView>;
    readonly status: number | null;
    readonly hackIdentifier: string | null;
    readonly languages: ReadonlyArray<string>;
    readonly title: string;
  }>;
};

type SubmitExamInput = {
  readonly courseId: string;
  readonly examId: number;
  readonly login?: string | undefined;
  readonly commitMethod: number;
};

type AnswerQuestionInput = {
  readonly questionId: number;
  readonly exerciseChoiceId: number | ReadonlyArray<number>;
  readonly answerText: string | null;
  readonly login?: string | undefined;
};

type AnswerBlanksInput = {
  readonly questionId: number;
  readonly answers: ReadonlyArray<string>;
  readonly login?: string | undefined;
};

type ProgramInfoInput = {
  readonly examId: number;
  readonly hackIdentifier: string;
  readonly workspace?: string | undefined;
  readonly login?: string | undefined;
};

type ProgramDebugInput = {
  readonly examId: number;
  readonly questionId: number;
  readonly hackIdentifier: string;
  readonly workspace?: string | undefined;
  readonly code: string;
  readonly language: ExamProgramLanguage;
  readonly input: string;
  readonly login?: string | undefined;
};

type ProgramSubmitInput = {
  readonly examId: number;
  readonly questionId: number;
  readonly hackIdentifier: string;
  readonly workspace?: string | undefined;
  readonly code: string;
  readonly language: ExamProgramLanguage;
  readonly login?: string | undefined;
};

type ListExamsRaw = EducoderApiResponse<"Course", "exercises">;
type ExamInfoRaw = EducoderApiResponse<"Exam", "info">;
type ExamStartRaw = EducoderApiResponse<"Exam", "start">;
type ExamTimeRaw = EducoderApiResponse<"Exam", "time">;
type ExamBeginCommitRaw = EducoderApiResponse<"Exam", "beginCommit">;
type ExamCommitRaw = EducoderApiResponse<"Exam", "commit">;
type AnswerQuestionRaw = EducoderApiResponse<"Exam", "answer">;
type AnswerBlanksRaw = ReadonlyArray<AnswerQuestionRaw>;
type MyproblemDetailRaw = EducoderApiResponse<"Myproblem", "detail">;
type MyproblemResultRaw = EducoderApiResponse<"Myproblem", "result">;

type ProgramInfoRaw = {
  readonly workspace: string;
  readonly detail: MyproblemDetailRaw;
};

type ProgramDebugRaw = {
  readonly workspace: string;
  readonly debug: EducoderApiResponse<"Myproblem", "codeDebug">;
  readonly result: MyproblemResultRaw;
};

type ProgramSubmitRaw = {
  readonly workspace: string;
  readonly submit: EducoderApiResponse<"Myproblem", "codeSubmit">;
  readonly result: MyproblemResultRaw;
};

type ListExamsView = {
  readonly total: number;
  readonly exams: Record<
    string,
    {
      readonly name: string;
      readonly author: string;
      readonly tips: string;
      readonly created: string;
      readonly time: number | null;
      readonly random: boolean;
      readonly locked: boolean;
      readonly screenOpen: boolean;
      readonly currentStatus: number;
      readonly exerciseStatus: number;
      readonly wholeStatus: number;
      readonly leftTime: string | null;
      readonly exerciseUserId: number;
      readonly commitMethod: string;
    }
  >;
};

type SubmitExamRaw = {
  readonly time: ExamTimeRaw;
  readonly preview: ExamBeginCommitRaw;
  readonly commit: ExamCommitRaw;
};

type SubmitExamView = {
  readonly submit: {
    readonly status: number;
    readonly message: string;
    readonly commitTime: string | null;
    readonly userExerciseTime: string | null;
    readonly leftTime: number | null;
    readonly studentLeftMinutes: number | null;
    readonly userEndTime: string | null;
    readonly unanswered: {
      readonly lab: number;
      readonly question: number;
      readonly oj: number;
    };
    readonly serverEndTime: string;
  };
};

type AnswerBlanksView = {
  readonly answers: ReadonlyArray<{
    readonly position: number;
    readonly status: number;
    readonly message: string;
  }>;
};

type ProgramInfoView = {
  readonly workspace: string;
  readonly problem: {
    readonly id: number;
    readonly name: string;
    readonly identifier: string;
    readonly difficulty: number | null;
    readonly timeLimit: number | null;
    readonly language: string | null;
    readonly languages: ReadonlyArray<string>;
    readonly description: string | null;
    readonly passed: boolean | null;
    readonly testCaseSize: number | null;
    readonly author: string | null;
  };
  readonly sample: {
    readonly input: string | null;
    readonly isFile: boolean | null;
  };
  readonly code: string | null;
};

type ProgramEvaluationView = {
  readonly workspace: string;
  readonly evaluation: {
    readonly status: number;
    readonly message: string;
    readonly passed: boolean | null;
    readonly input: string | null;
    readonly output: string | null;
    readonly expectedOutput: string | null;
    readonly errorLine: number | null;
    readonly errorMessage: string | null;
    readonly executeTime: number | null;
    readonly executeMemory: number | null;
  };
};

const formatProgramEvaluationView = (workspace: string, result: MyproblemResultRaw): ProgramEvaluationView => {
  const data = result.data ?? null;

  return {
    workspace,
    evaluation: {
      status: result.status,
      message: result.message,
      passed: data?.passed ?? null,
      input: data?.input ?? null,
      output: decodeResultText(data?.output),
      expectedOutput: decodeResultText(data?.expected_output),
      errorLine: data?.error_line ?? null,
      errorMessage: decodeResultText(data?.error_msg),
      executeTime: data?.execute_time ?? null,
      executeMemory: data?.execute_memory ?? null,
    },
  };
};

export type ExamFeatureShape = {
  readonly parseChoiceIds: (value: string) => Effect.Effect<ReadonlyArray<number>, AnswerInputError>;
  readonly list: FeatureWorkflow<ListExamsInput, ListExamsRaw, ListExamsView>;
  readonly getInfo: FeatureWorkflow<ExamInput, ExamInfoRaw, ExamInfoRaw>;
  readonly start: FeatureWorkflow<ExamInput, ExamStartRaw, ExamStartRaw>;
  readonly show: FeatureWorkflow<ShowExamInput, ExamStartRaw, ShowExamView>;
  readonly submit: FeatureWorkflow<SubmitExamInput, SubmitExamRaw, SubmitExamView>;
  readonly answer: FeatureWorkflow<AnswerQuestionInput, AnswerQuestionRaw, AnswerQuestionRaw>;
  readonly answerBlanks: FeatureWorkflow<AnswerBlanksInput, AnswerBlanksRaw, AnswerBlanksView>;
  readonly getProgramInfo: FeatureWorkflow<ProgramInfoInput, ProgramInfoRaw, ProgramInfoView>;
  readonly debugProgram: FeatureWorkflow<ProgramDebugInput, ProgramDebugRaw, ProgramEvaluationView>;
  readonly submitProgram: FeatureWorkflow<ProgramSubmitInput, ProgramSubmitRaw, ProgramEvaluationView>;
};

export class ExamFeature extends Context.Service<ExamFeature, ExamFeatureShape>()(
  "open-educoder/services/features/ExamFeature",
) {
  public static readonly layer = Layer.effect(
    ExamFeature,
    Effect.gen(function* () {
      const ctx = yield* AppContext;
      const educoder = yield* EducoderApi;

      const resolveLogin = Effect.fn("features.exam.resolveLogin")(function* (login?: string | undefined) {
        if (login !== undefined) {
          return login;
        }

        const user = yield* ctx.user;

        return user.login;
      });

      const saveAnswer = (
        login: string,
        input: {
          readonly questionId: number;
          readonly exerciseChoiceId: number | ReadonlyArray<number>;
          readonly answerText: string | null;
        },
      ) =>
        educoder.Exam.answer({
          params: {
            questionId: input.questionId,
          },
          query: {
            zzud: login,
          },
          payload: {
            questionId: input.questionId,
            exercise_choice_id: input.exerciseChoiceId,
            answer_text: input.answerText,
          },
        });

      const parseChoiceIds: ExamFeatureShape["parseChoiceIds"] = Effect.fn("features.exam.parseChoiceIds")(
        function* (value) {
          const parts = value.split(",").map((item) => item.trim());
          const parsed = parts.map((item) => Number(item));

          if (
            parts.length === 0 ||
            parts.some((item) => item.length === 0) ||
            parsed.some((item) => !Number.isInteger(item))
          ) {
            return yield* new AnswerInputError({
              message: "Provide choice-ids as a comma-separated list of integers.",
            });
          }

          return parsed;
        },
      );

      const list: ExamFeatureShape["list"] = Effect.fn("features.exam.list")(function* (input) {
        const login = yield* resolveLogin(input.login);
        const raw = yield* educoder.Course.exercises({
          params: {
            courseId: input.courseId,
          },
          query: {
            coursesId: input.courseId,
            limit: input.limit,
            type: input.type,
            id: input.courseId,
            page: input.page,
            zzud: login,
          },
        });

        return {
          raw,
          view: {
            total: raw.total_count,
            exams: Object.fromEntries(
              raw.exercises.map((exam) => [
                exam.id,
                {
                  name: exam.exercise_name,
                  author: exam.author ?? "",
                  tips: (exam.exercise_tips ?? []).join(", "),
                  created: exam.created_at,
                  time: exam.time ?? null,
                  random: exam.is_random,
                  locked: exam.is_locked,
                  screenOpen: exam.screen_open,
                  currentStatus: exam.current_status,
                  exerciseStatus: exam.exercise_status,
                  wholeStatus: exam.whole_exercise_status,
                  leftTime: exam.exercise_left_time ?? null,
                  exerciseUserId: exam.exercise_user_id,
                  commitMethod: exam.commit_method ?? "",
                },
              ]),
            ),
          },
        };
      });

      const getInfo: ExamFeatureShape["getInfo"] = Effect.fn("features.exam.info")(function* (input) {
        const login = yield* resolveLogin(input.login);
        const raw = yield* educoder.Exam.info(makeExamRequest(input.courseId, input.examId, login));

        if (raw.status !== 0) {
          return yield* new ExamAccessError({ status: raw.status, message: raw.message });
        }

        return {
          raw,
          view: raw,
        };
      });

      const start: ExamFeatureShape["start"] = Effect.fn("features.exam.start")(function* (input) {
        const login = yield* resolveLogin(input.login);
        const raw = yield* educoder.Exam.start(makeExamRequest(input.courseId, input.examId, login));

        const status = raw.status ?? 0;

        if (status !== 0) {
          return yield* new ExamAccessError({ status, message: raw.message ?? "" });
        }

        return {
          raw,
          view: raw,
        };
      });

      const show: ExamFeatureShape["show"] = Effect.fn("features.exam.show")(function* (input) {
        const started = yield* start(input);
        const questionTypes = started.raw.exercise_question_types ?? [];
        const questions = questionTypes.flatMap((questionType) =>
          questionType.items.map((question) => {
            const choices = question.question_choices ?? [];

            return {
              number: question.question_num,
              id: question.question_id,
              type: questionType.name,
              typeId: question.question_type,
              score: question.question_score,
              blankCount: question.multi_count ?? null,
              answers: formatTextAnswers(question.user_answer),
              choices: formatChoices(choices, input.withChoiceContent),
              status: question.ques_status ?? null,
              hackIdentifier: question.hack_identifier ?? null,
              languages: question.languages ?? [],
              title: question.question_title,
            };
          }),
        );
        const view = {
          questions,
        };

        return {
          raw: started.raw,
          view,
        };
      });

      const submit: ExamFeatureShape["submit"] = Effect.fn("features.exam.submit")(function* (input) {
        const login = yield* resolveLogin(input.login);
        const examRequest = makeExamRequest(input.courseId, input.examId, login);
        const time = yield* educoder.Exam.time(examRequest);
        const preview = yield* educoder.Exam.beginCommit(makeBeginCommitRequest(input.examId, login));
        const commit = yield* educoder.Exam.commit(makeCommitRequest(input.examId, login, input.commitMethod));
        const raw = {
          time,
          preview,
          commit,
        };

        return {
          raw,
          view: {
            submit: {
              status: commit.status,
              message: commit.message,
              commitTime: commit.data?.commit_time ?? null,
              userExerciseTime: commit.data?.user_exercise_time ?? null,
              leftTime: time.left_time ?? null,
              studentLeftMinutes: time.student_left_minutes ?? null,
              userEndTime: time.user_end_time ?? null,
              unanswered: {
                lab: preview.shixun_undo,
                question: preview.question_undo,
                oj: preview.oj_undo,
              },
              serverEndTime: preview.end_time,
            },
          },
        };
      });

      const answer: ExamFeatureShape["answer"] = Effect.fn("features.exam.answer")(function* (input) {
        const login = yield* resolveLogin(input.login);
        const raw = yield* saveAnswer(login, input);

        return {
          raw,
          view: raw,
        };
      });

      const answerBlanks: ExamFeatureShape["answerBlanks"] = Effect.fn("features.exam.answerBlanks")(function* (input) {
        if (input.answers.length < 1) {
          return yield* new AnswerInputError({
            message: "Provide at least one blank answer.",
          });
        }

        const login = yield* resolveLogin(input.login);
        const raw = yield* Effect.forEach(input.answers, (answerText, index) =>
          saveAnswer(login, {
            questionId: input.questionId,
            exerciseChoiceId: index + 1,
            answerText,
          }),
        );

        return {
          raw,
          view: {
            answers: raw.map((response, index) => ({
              position: index + 1,
              status: response.status,
              message: response.message,
            })),
          },
        };
      });

      const resolveProgramWorkspace = Effect.fn("features.exam.resolveProgramWorkspace")(function* (
        hackIdentifier: string,
        login: string,
        workspace?: string | undefined,
      ) {
        if (workspace !== undefined) {
          return workspace;
        }

        const started = yield* educoder.Myproblem.start({
          params: {
            identifier: hackIdentifier,
          },
          query: {
            zzud: login,
          },
        });

        if (started.status !== 0) {
          return yield* new ExamAccessError({
            status: started.status,
            message: started.message,
          });
        }

        return started.identifier;
      });

      const pollProgramResult = Effect.fn("features.exam.pollProgramResult")(function* (
        workspace: string,
        login: string,
        mode: "debug" | "submit",
      ) {
        const fetchResult = educoder.Myproblem.result({
          params: {
            identifier: workspace,
          },
          query: {
            mode,
            zzud: login,
          },
        });

        let result = yield* fetchResult;

        for (let attempt = 1; attempt < ResultPollMaxAttempts && result.status === ResultEvaluating; attempt += 1) {
          yield* Effect.sleep(ResultPollIntervalMs);
          result = yield* fetchResult;
        }

        return result;
      });

      const getProgramInfo: ExamFeatureShape["getProgramInfo"] = Effect.fn("features.exam.getProgramInfo")(
        function* (input) {
          const login = yield* resolveLogin(input.login);
          const workspace = yield* resolveProgramWorkspace(input.hackIdentifier, login, input.workspace);
          const detail = yield* educoder.Myproblem.detail({
            params: {
              identifier: workspace,
            },
            query: {
              exercise_id: String(input.examId),
              zzud: login,
            },
          });

          const status = detail.status ?? 0;

          if (status !== 0 || detail.hack === null || detail.hack === undefined) {
            return yield* new ExamAccessError({
              status: status === 0 ? -1 : status,
              message: detail.message ?? "Failed to load exam programming problem.",
            });
          }

          const code = detail.hack.code;

          return {
            raw: {
              workspace,
              detail,
            },
            view: {
              workspace,
              problem: {
                id: detail.hack.id,
                name: detail.hack.name,
                identifier: detail.hack.identifier,
                difficulty: detail.hack.difficult ?? null,
                timeLimit: detail.hack.time_limit ?? null,
                language: detail.hack.language ?? null,
                languages: detail.hack.all_language ?? [],
                description: detail.hack.description ?? null,
                passed: detail.hack.passed ?? null,
                testCaseSize: detail.hack.test_case_size ?? null,
                author: detail.hack.username ?? null,
              },
              sample: {
                input: detail.test_case?.input ?? null,
                isFile: detail.test_case?.is_file ?? null,
              },
              code: code === null || code === undefined || code === "" ? null : decodeBase64(code),
            },
          };
        },
      );

      const debugProgram: ExamFeatureShape["debugProgram"] = Effect.fn("features.exam.debugProgram")(function* (input) {
        if (input.input.length < 1) {
          return yield* new AnswerInputError({
            message: "Provide debug input.",
          });
        }

        const login = yield* resolveLogin(input.login);
        const workspace = yield* resolveProgramWorkspace(input.hackIdentifier, login, input.workspace);
        const extras = {
          exercise_id: String(input.examId),
          question_id: String(input.questionId),
        };
        const updated = yield* educoder.Myproblem.updateCode({
          params: {
            identifier: workspace,
          },
          query: {
            zzud: login,
          },
          payload: {
            code: encodeBase64(input.code),
            language: input.language,
            ...extras,
          },
        });

        if (updated.status !== 0) {
          return yield* new ExamAccessError({
            status: updated.status,
            message: updated.message,
          });
        }

        const debug = yield* educoder.Myproblem.codeDebug({
          params: {
            identifier: workspace,
          },
          query: {
            zzud: login,
          },
          payload: {
            input: input.input,
            extras,
          },
        });

        if (debug.status !== 0) {
          return yield* new ExamAccessError({
            status: debug.status,
            message: debug.message,
          });
        }

        const result = yield* pollProgramResult(workspace, login, "debug");

        return {
          raw: {
            workspace,
            debug,
            result,
          },
          view: formatProgramEvaluationView(workspace, result),
        };
      });

      const submitProgram: ExamFeatureShape["submitProgram"] = Effect.fn("features.exam.submitProgram")(
        function* (input) {
          const login = yield* resolveLogin(input.login);
          const workspace = yield* resolveProgramWorkspace(input.hackIdentifier, login, input.workspace);
          const extras = {
            exercise_id: String(input.examId),
            question_id: String(input.questionId),
          };
          const updated = yield* educoder.Myproblem.updateCode({
            params: {
              identifier: workspace,
            },
            query: {
              zzud: login,
            },
            payload: {
              code: encodeBase64(input.code),
              language: input.language,
              ...extras,
            },
          });

          if (updated.status !== 0) {
            return yield* new ExamAccessError({
              status: updated.status,
              message: updated.message,
            });
          }

          const submitResponse = yield* educoder.Myproblem.codeSubmit({
            params: {
              identifier: workspace,
            },
            query: {
              zzud: login,
            },
            payload: {
              extras,
            },
          });

          if (submitResponse.status !== 0) {
            return yield* new ExamAccessError({
              status: submitResponse.status,
              message: submitResponse.message,
            });
          }

          const result = yield* pollProgramResult(workspace, login, "submit");

          yield* educoder.Exam.saveHackEvaluate({
            params: {
              questionId: input.questionId,
            },
            query: {
              zzud: login,
            },
          });

          return {
            raw: {
              workspace,
              submit: submitResponse,
              result,
            },
            view: formatProgramEvaluationView(workspace, result),
          };
        },
      );

      return ExamFeature.of({
        parseChoiceIds,
        list,
        getInfo,
        start,
        show,
        submit,
        answer,
        answerBlanks,
        getProgramInfo,
        debugProgram,
        submitProgram,
      });
    }),
  );
}
