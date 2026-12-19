import { Context, Data, Effect, Layer } from "effect";

import { AppContext } from "../context/index.js";
import { ChaoxingApi, type ChaoxingApiError, type ChaoxingCourseRef } from "../providers/chaoxing/index.js";
import type {
  ChaoxingActivityListResponse,
  ChaoxingAiEvaluateResponse,
  ChaoxingAnanasStatus,
  ChaoxingBackClazzResponse,
  ChaoxingNoticeListResponse,
  ChaoxingUserInfoResponse,
} from "../providers/chaoxing/interfaces/index.js";
import type {
  ChaoxingChapterItem,
  ChaoxingChapterTask,
  ChaoxingExamItem,
  ChaoxingMaterialItem,
  ChaoxingWorkItem,
  ChaoxingWorkTask,
} from "../providers/chaoxing/parsers.js";
import type { FeatureResult, FeatureWorkflow } from "./shared.js";

export class ChaoxingCourseNotFoundError extends Data.TaggedError("ChaoxingCourseNotFoundError")<{
  readonly courseId: string;
  readonly clazzId?: string | undefined;
  readonly message: string;
}> {}

export class ChaoxingActivityNotFoundError extends Data.TaggedError("ChaoxingActivityNotFoundError")<{
  readonly activityId: string;
  readonly message: string;
}> {}

export interface ChaoxingCourseSummary {
  readonly courseId: string;
  readonly clazzId: string;
  readonly cpi: string;
  readonly name: string;
  readonly clazzName: string;
  readonly teacher: string;
  readonly studentCount: number;
  readonly status: "ended" | "active";
  readonly hasWorkMsg: boolean;
  readonly hasExamMsg: boolean;
  readonly hasCourseDataMsg: boolean;
}

export interface ChaoxingCourseListView {
  readonly total: number;
  readonly courses: ReadonlyArray<ChaoxingCourseSummary>;
}

export interface ChaoxingCourseInput {
  readonly courseId: string;
  readonly clazzId?: string | undefined;
  readonly cpi?: string | undefined;
}

export interface ChaoxingWorkTaskInput {
  readonly url: string;
}

export interface ChaoxingNoticesInput {
  readonly page?: number | undefined;
  readonly size?: number | undefined;
  readonly type?: number | undefined;
}

export interface ChaoxingDownloadMaterialInput {
  readonly objectId: string;
}

export interface ChaoxingActivityInfoInput extends ChaoxingCourseInput {
  readonly activityId: string;
}

export interface ChaoxingChapterTasksInput extends ChaoxingCourseInput {
  readonly knowledgeId: string;
}

export type ChaoxingFeatureShape = {
  readonly getUser: Effect.Effect<
    FeatureResult<ChaoxingUserInfoResponse, ChaoxingUserInfoResponse["msg"]>,
    ChaoxingApiError
  >;
  readonly listCourses: Effect.Effect<
    FeatureResult<ChaoxingBackClazzResponse, ChaoxingCourseListView>,
    ChaoxingApiError
  >;
  readonly getCourseInfo: FeatureWorkflow<
    ChaoxingCourseInput,
    ChaoxingCourseSummary,
    ChaoxingCourseSummary,
    ChaoxingApiError | ChaoxingCourseNotFoundError
  >;
  readonly listWorks: FeatureWorkflow<
    ChaoxingCourseInput,
    ReadonlyArray<ChaoxingWorkItem>,
    { readonly course: ChaoxingCourseRef; readonly works: ReadonlyArray<ChaoxingWorkItem> },
    ChaoxingApiError | ChaoxingCourseNotFoundError
  >;
  readonly getWorkTask: FeatureWorkflow<ChaoxingWorkTaskInput, ChaoxingWorkTask, ChaoxingWorkTask, ChaoxingApiError>;
  readonly listExams: FeatureWorkflow<
    ChaoxingCourseInput,
    ReadonlyArray<ChaoxingExamItem>,
    { readonly course: ChaoxingCourseRef; readonly exams: ReadonlyArray<ChaoxingExamItem> },
    ChaoxingApiError | ChaoxingCourseNotFoundError
  >;
  readonly listMaterials: FeatureWorkflow<
    ChaoxingCourseInput,
    ReadonlyArray<ChaoxingMaterialItem>,
    { readonly course: ChaoxingCourseRef; readonly materials: ReadonlyArray<ChaoxingMaterialItem> },
    ChaoxingApiError | ChaoxingCourseNotFoundError
  >;
  readonly downloadMaterial: FeatureWorkflow<
    ChaoxingDownloadMaterialInput,
    ChaoxingAnanasStatus,
    { readonly status: ChaoxingAnanasStatus; readonly bytes: Uint8Array },
    ChaoxingApiError
  >;
  readonly listActivities: FeatureWorkflow<
    ChaoxingCourseInput,
    ChaoxingActivityListResponse,
    {
      readonly course: ChaoxingCourseRef;
      readonly activities: ChaoxingActivityListResponse["data"]["activeList"];
    },
    ChaoxingApiError | ChaoxingCourseNotFoundError
  >;
  readonly getActivityInfo: FeatureWorkflow<
    ChaoxingActivityInfoInput,
    ChaoxingAiEvaluateResponse,
    ChaoxingAiEvaluateResponse["data"],
    ChaoxingApiError | ChaoxingCourseNotFoundError | ChaoxingActivityNotFoundError
  >;
  readonly listNotices: FeatureWorkflow<
    ChaoxingNoticesInput,
    ChaoxingNoticeListResponse,
    ChaoxingNoticeListResponse["notices"]["list"],
    ChaoxingApiError
  >;
  readonly listChapters: FeatureWorkflow<
    ChaoxingCourseInput,
    ReadonlyArray<ChaoxingChapterItem>,
    { readonly course: ChaoxingCourseRef; readonly chapters: ReadonlyArray<ChaoxingChapterItem> },
    ChaoxingApiError | ChaoxingCourseNotFoundError
  >;
  readonly listChapterTasks: FeatureWorkflow<
    ChaoxingChapterTasksInput,
    ReadonlyArray<ChaoxingChapterTask>,
    {
      readonly course: ChaoxingCourseRef;
      readonly knowledgeId: string;
      readonly tasks: ReadonlyArray<ChaoxingChapterTask>;
    },
    ChaoxingApiError | ChaoxingCourseNotFoundError
  >;
};

const extractCourses = (
  raw: ChaoxingBackClazzResponse,
): ReadonlyArray<Omit<ChaoxingCourseSummary, "hasWorkMsg" | "hasExamMsg" | "hasCourseDataMsg">> =>
  raw.channelList.flatMap((channel) => {
    const course = channel.content.course.data[0];
    if (channel.cataName !== "课程" || course === undefined) {
      return [];
    }

    return [
      {
        courseId: String(course.id),
        clazzId: String(channel.key),
        cpi: String(channel.cpi),
        name: course.name,
        clazzName: channel.content.name,
        teacher: course.teacherfactor,
        studentCount: channel.content.studentcount,
        status: channel.content.isretire === 1 ? ("ended" as const) : ("active" as const),
      },
    ];
  });

const extractStuUrlFromActivityContent = (content: string | null | undefined): string | null => {
  if (content === null || content === undefined || content.length === 0) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(content);
    if (typeof parsed === "object" && parsed !== null && "stuUrl" in parsed) {
      const stuUrl = (parsed as { readonly stuUrl?: unknown }).stuUrl;
      return typeof stuUrl === "string" && stuUrl.length > 0 ? stuUrl : null;
    }
    return null;
  } catch {
    return null;
  }
};

export class ChaoxingFeature extends Context.Service<ChaoxingFeature, ChaoxingFeatureShape>()(
  "openedu/services/features/ChaoxingFeature",
) {
  public static readonly layer = Layer.effect(
    ChaoxingFeature,
    Effect.gen(function* () {
      const ctx = yield* AppContext;
      const api = yield* ChaoxingApi;

      const resolveCourseRef = (
        input: ChaoxingCourseInput,
      ): Effect.Effect<ChaoxingCourseRef, ChaoxingApiError | ChaoxingCourseNotFoundError> =>
        Effect.gen(function* () {
          if (input.clazzId !== undefined && input.cpi !== undefined) {
            return {
              courseId: input.courseId,
              clazzId: input.clazzId,
              cpi: input.cpi,
            };
          }

          const raw = yield* api.listCourses;
          const candidates = extractCourses(raw).filter((course) => course.courseId === input.courseId);
          const matched =
            input.clazzId === undefined ? candidates[0] : candidates.find((course) => course.clazzId === input.clazzId);

          if (matched === undefined) {
            return yield* new ChaoxingCourseNotFoundError({
              courseId: input.courseId,
              clazzId: input.clazzId,
              message:
                input.clazzId === undefined
                  ? `Chaoxing course "${input.courseId}" was not found.`
                  : `Chaoxing course "${input.courseId}" with class "${input.clazzId}" was not found.`,
            });
          }

          return {
            courseId: matched.courseId,
            clazzId: matched.clazzId,
            cpi: matched.cpi,
          };
        });

      const getUser: ChaoxingFeatureShape["getUser"] = Effect.gen(function* () {
        const raw = yield* ctx.chaoxingUser;
        return {
          raw,
          view: raw.msg,
        };
      }).pipe(Effect.withSpan("features.chaoxing.getUser"));

      const listCourses: ChaoxingFeatureShape["listCourses"] = Effect.gen(function* () {
        const raw = yield* api.listCourses;
        const baseCourses = extractCourses(raw);
        const pendingItems = yield* api.getPending(baseCourses.map((course) => course.clazzId));
        const pendingByClass = new Map(pendingItems.map((item) => [item.classid, item]));

        const courses: ReadonlyArray<ChaoxingCourseSummary> = baseCourses.map((course) => {
          const pending = pendingByClass.get(course.clazzId);
          return {
            courseId: course.courseId,
            clazzId: course.clazzId,
            cpi: course.cpi,
            name: course.name,
            clazzName: course.clazzName,
            teacher: course.teacher,
            studentCount: course.studentCount,
            status: course.status,
            hasWorkMsg: pending?.hasWorkMsg ?? false,
            hasExamMsg: pending?.hasExamMsg ?? false,
            hasCourseDataMsg: pending?.hasCourseDataMsg ?? false,
          };
        });

        return {
          raw,
          view: {
            total: courses.length,
            courses,
          },
        };
      }).pipe(Effect.withSpan("features.chaoxing.listCourses"));

      const getCourseInfo: ChaoxingFeatureShape["getCourseInfo"] = Effect.fn("features.chaoxing.getCourseInfo")(
        function* (input) {
          const list = yield* listCourses;
          const candidates = list.view.courses.filter((course) => course.courseId === input.courseId);
          const matched =
            input.clazzId === undefined ? candidates[0] : candidates.find((course) => course.clazzId === input.clazzId);

          if (matched === undefined) {
            return yield* new ChaoxingCourseNotFoundError({
              courseId: input.courseId,
              clazzId: input.clazzId,
              message: `Chaoxing course "${input.courseId}" was not found.`,
            });
          }

          return {
            raw: matched,
            view: matched,
          };
        },
      );

      const listWorks: ChaoxingFeatureShape["listWorks"] = Effect.fn("features.chaoxing.listWorks")(function* (input) {
        const course = yield* resolveCourseRef(input);
        const tokens = yield* api.resolveCourseTokens(course);
        const works = yield* api.listWorks(tokens);

        return {
          raw: works,
          view: { course, works },
        };
      });

      const getWorkTask: ChaoxingFeatureShape["getWorkTask"] = Effect.fn("features.chaoxing.getWorkTask")(
        function* (input) {
          const task = yield* api.getWorkTask(input.url);

          return {
            raw: task,
            view: task,
          };
        },
      );

      const listExams: ChaoxingFeatureShape["listExams"] = Effect.fn("features.chaoxing.listExams")(function* (input) {
        const course = yield* resolveCourseRef(input);
        const tokens = yield* api.resolveCourseTokens(course);
        const exams = yield* api.listExams(tokens);

        return {
          raw: exams,
          view: { course, exams },
        };
      });

      const listMaterials: ChaoxingFeatureShape["listMaterials"] = Effect.fn("features.chaoxing.listMaterials")(
        function* (input) {
          const course = yield* resolveCourseRef(input);
          const tokens = yield* api.resolveCourseTokens(course);
          const materials = yield* api.listMaterials(tokens);

          return {
            raw: materials,
            view: { course, materials },
          };
        },
      );

      const downloadMaterial: ChaoxingFeatureShape["downloadMaterial"] = Effect.fn(
        "features.chaoxing.downloadMaterial",
      )(function* (input) {
        const status = yield* api.getMaterialStatus(input.objectId);
        const bytes = yield* api.downloadBinary(status.download);

        return {
          raw: status,
          view: { status, bytes },
        };
      });

      const listActivities: ChaoxingFeatureShape["listActivities"] = Effect.fn("features.chaoxing.listActivities")(
        function* (input) {
          const course = yield* resolveCourseRef(input);
          const user = yield* ctx.chaoxingUser;
          const raw = yield* api.listActivities({
            fid: String(user.msg.fid),
            courseId: course.courseId,
            clazzId: course.clazzId,
          });

          return {
            raw,
            view: {
              course,
              activities: raw.data.activeList,
            },
          };
        },
      );

      const getActivityInfo: ChaoxingFeatureShape["getActivityInfo"] = Effect.fn("features.chaoxing.getActivityInfo")(
        function* (input) {
          const list = yield* listActivities(input);
          const matched = list.view.activities.find((item) => String(item.id) === input.activityId);

          if (matched === undefined) {
            return yield* new ChaoxingActivityNotFoundError({
              activityId: input.activityId,
              message: `Chaoxing activity "${input.activityId}" was not found in course "${input.courseId}".`,
            });
          }

          const stuUrl = extractStuUrlFromActivityContent(matched.content);
          if (stuUrl === null) {
            return yield* new ChaoxingActivityNotFoundError({
              activityId: input.activityId,
              message: `Activity "${input.activityId}" does not expose an AI-evaluate detail URL.`,
            });
          }

          const raw = yield* api.getAiEvaluateTask({
            courseId: list.view.course.courseId,
            clazzId: list.view.course.clazzId,
            cpi: list.view.course.cpi,
            stuUrl,
          });

          return {
            raw,
            view: raw.data,
          };
        },
      );

      const listNotices: ChaoxingFeatureShape["listNotices"] = Effect.fn("features.chaoxing.listNotices")(
        function* (input) {
          const raw = yield* api.listNotices(input);

          return {
            raw,
            view: raw.notices.list,
          };
        },
      );

      const listChapters: ChaoxingFeatureShape["listChapters"] = Effect.fn("features.chaoxing.listChapters")(
        function* (input) {
          const course = yield* resolveCourseRef(input);
          const chapters = yield* api.listChapters(course);

          return {
            raw: chapters,
            view: { course, chapters },
          };
        },
      );

      const listChapterTasks: ChaoxingFeatureShape["listChapterTasks"] = Effect.fn(
        "features.chaoxing.listChapterTasks",
      )(function* (input) {
        const course = yield* resolveCourseRef(input);
        const tasks = yield* api.listChapterTasks({ course, knowledgeId: input.knowledgeId });

        return {
          raw: tasks,
          view: { course, knowledgeId: input.knowledgeId, tasks },
        };
      });

      return ChaoxingFeature.of({
        getUser,
        listCourses,
        getCourseInfo,
        listWorks,
        getWorkTask,
        listExams,
        listMaterials,
        downloadMaterial,
        listActivities,
        getActivityInfo,
        listNotices,
        listChapters,
        listChapterTasks,
      });
    }),
  );
}
