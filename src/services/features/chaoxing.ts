import { Context, Data, Effect, Layer } from "effect";

import { ChaoxingApi, type ChaoxingApiError, type ChaoxingCourseRef } from "../chaoxing-api/index.js";
import type {
  ChaoxingActivityListResponse,
  ChaoxingBackClazzResponse,
  ChaoxingUserInfoResponse,
} from "../chaoxing-api/interfaces/index.js";
import type {
  ChaoxingExamItem,
  ChaoxingMaterialItem,
  ChaoxingWorkItem,
  ChaoxingWorkTask,
} from "../chaoxing-api/parsers.js";
import type { FeatureResult, FeatureWorkflow } from "./shared.js";

export class ChaoxingCourseNotFoundError extends Data.TaggedError("ChaoxingCourseNotFoundError")<{
  readonly courseId: string;
  readonly clazzId?: string | undefined;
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

export type ChaoxingFeatureShape = {
  readonly getUser: Effect.Effect<
    FeatureResult<ChaoxingUserInfoResponse, ChaoxingUserInfoResponse["msg"]>,
    ChaoxingApiError
  >;
  readonly listCourses: Effect.Effect<
    FeatureResult<ChaoxingBackClazzResponse, ChaoxingCourseListView>,
    ChaoxingApiError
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
  readonly listActivities: FeatureWorkflow<
    ChaoxingCourseInput,
    ChaoxingActivityListResponse,
    {
      readonly course: ChaoxingCourseRef;
      readonly activities: ChaoxingActivityListResponse["data"]["activeList"];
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

export class ChaoxingFeature extends Context.Service<ChaoxingFeature, ChaoxingFeatureShape>()(
  "openedu/services/features/ChaoxingFeature",
) {
  public static readonly layer = Layer.effect(
    ChaoxingFeature,
    Effect.gen(function* () {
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
        const raw = yield* api.getUserInfo;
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

      const listActivities: ChaoxingFeatureShape["listActivities"] = Effect.fn("features.chaoxing.listActivities")(
        function* (input) {
          const course = yield* resolveCourseRef(input);
          const user = yield* api.getUserInfo;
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

      return ChaoxingFeature.of({
        getUser,
        listCourses,
        listWorks,
        getWorkTask,
        listExams,
        listMaterials,
        listActivities,
      });
    }),
  );
}
