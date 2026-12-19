import { Console, Effect, Option } from "effect";
import { Argument, Command, Flag } from "effect/cli";

import { ChaoxingFeature } from "../services/features/chaoxing.js";
import type {
  ChaoxingExamItem,
  ChaoxingMaterialItem,
  ChaoxingWorkItem,
  ChaoxingWorkTask,
} from "../services/providers/chaoxing/parsers.js";
import { renderFields, renderListedCount, renderTable } from "./shared/output.js";

const CourseId = Argument.String("course-id").pipe(
  Argument.withDescription("Chaoxing course ID shown by `chaoxing courses`."),
);
const ClassId = Argument.String("clazz-id").pipe(
  Argument.withDescription("Optional Chaoxing class ID when enrolled in multiple classes for the same course."),
  Argument.optional,
);
const JsonFlag = Flag.Boolean("json").pipe(Flag.withDescription("Print raw output as JSON."), Flag.withDefault(false));

const printJson = (value: unknown) => Console.log(JSON.stringify(value, null, 2));

const renderChaoxingUser = (view: {
  readonly uid: number;
  readonly uname: string;
  readonly name: string;
  readonly fid: number;
  readonly schoolname?: string | undefined;
  readonly studentcode?: string | undefined;
  readonly roleid?: string | undefined;
}) =>
  [
    "CHAOXING USER",
    renderFields([
      ["UID", view.uid],
      ["Username", view.uname],
      ["Name", view.name],
      ["School", view.schoolname ?? "-"],
      ["FID", view.fid],
      ["Student Code", view.studentcode ?? "-"],
      ["Role", view.roleid ?? "-"],
    ]),
  ].join("\n");

export const renderChaoxingCourses = (view: {
  readonly total: number;
  readonly courses: ReadonlyArray<{
    readonly courseId: string;
    readonly clazzId: string;
    readonly cpi: string;
    readonly name: string;
    readonly clazzName: string;
    readonly teacher: string;
    readonly status: "ended" | "active";
    readonly hasWorkMsg: boolean;
    readonly hasExamMsg: boolean;
    readonly hasCourseDataMsg: boolean;
  }>;
}) =>
  [
    "CHAOXING COURSES",
    renderFields([["Total", view.total]]),
    "",
    renderTable(view.courses, [
      { header: "COURSE", value: (row) => row.courseId },
      { header: "CLASS", value: (row) => row.clazzId },
      { header: "STATE", value: (row) => row.status },
      {
        header: "PENDING",
        value: (row) =>
          [row.hasWorkMsg ? "work" : null, row.hasExamMsg ? "exam" : null, row.hasCourseDataMsg ? "data" : null]
            .filter((item): item is string => item !== null)
            .join(",") || "-",
      },
      { header: "TEACHER", value: (row) => row.teacher },
      { header: "CLASS NAME", value: (row) => row.clazzName },
      { header: "NAME", value: (row) => row.name },
    ]),
    "",
    renderListedCount(view.courses.length, "course"),
  ].join("\n");

export const renderChaoxingWorks = (courseId: string, works: ReadonlyArray<ChaoxingWorkItem>) =>
  [
    "CHAOXING ASSIGNMENTS",
    renderFields([
      ["Course", courseId],
      ["Total", works.length],
    ]),
    "",
    renderTable(works, [
      { header: "ID", value: (row) => row.workId ?? "-" },
      { header: "STATUS", value: (row) => row.status || "-" },
      { header: "REMAINING", value: (row) => row.remaining || "-" },
      { header: "TITLE", value: (row) => row.title },
      { header: "URL", value: (row) => row.url || "-" },
    ]),
    "",
    renderListedCount(works.length, "assignment"),
  ].join("\n");

const renderChaoxingWorkTask = (task: ChaoxingWorkTask) =>
  [
    "CHAOXING WORK TASK",
    renderFields([
      ["Title", task.title || "-"],
      ["Status", task.status || "-"],
      ["Time", task.timeRange || "-"],
      ["Questions", task.questionCount || task.questions.length],
      ["Max Score", task.maxScore || "-"],
    ]),
    ...(task.questions.length === 0
      ? []
      : [
          "",
          "QUESTIONS",
          ...task.questions.map((question, index) =>
            [`${index + 1}. ${question.type || "Question"} (${question.id || "-"})`, question.prompt]
              .filter((part) => part.length > 0)
              .join("\n"),
          ),
        ]),
  ].join("\n");

export const renderChaoxingExams = (courseId: string, exams: ReadonlyArray<ChaoxingExamItem>) =>
  [
    "CHAOXING EXAMS",
    renderFields([
      ["Course", courseId],
      ["Total", exams.length],
    ]),
    "",
    renderTable(exams, [
      { header: "EXAM", value: (row) => row.examId ?? "-" },
      { header: "STATUS", value: (row) => row.status || "-" },
      { header: "REMAINING", value: (row) => row.remaining || "-" },
      { header: "TITLE", value: (row) => row.title },
    ]),
    "",
    renderListedCount(exams.length, "exam"),
  ].join("\n");

const renderChaoxingMaterials = (courseId: string, materials: ReadonlyArray<ChaoxingMaterialItem>) =>
  [
    "CHAOXING MATERIALS",
    renderFields([
      ["Course", courseId],
      ["Total", materials.length],
    ]),
    "",
    renderTable(materials, [
      { header: "ID", value: (row) => row.id },
      { header: "TYPE", value: (row) => row.type },
      { header: "SIZE", value: (row) => row.size || "-" },
      { header: "CREATOR", value: (row) => row.creator || "-" },
      { header: "UPDATED", value: (row) => row.updatedAt || "-" },
      { header: "NAME", value: (row) => row.name },
    ]),
    "",
    renderListedCount(materials.length, "material"),
  ].join("\n");

const Whoami = Command.make(
  "whoami",
  { json: JsonFlag },
  Effect.fn("chaoxing.whoami")(function* (input) {
    const feature = yield* ChaoxingFeature;
    const result = yield* feature.getUser;

    if (input.json) {
      return yield* printJson(result.raw);
    }

    yield* Console.log(renderChaoxingUser(result.view));
  }),
).pipe(Command.withDescription("Show the authenticated Chaoxing user profile."), Command.withAlias("w"));

const Courses = Command.make(
  "courses",
  { json: JsonFlag },
  Effect.fn("chaoxing.courses")(function* (input) {
    const feature = yield* ChaoxingFeature;
    const result = yield* feature.listCourses;

    if (input.json) {
      return yield* printJson(result.raw);
    }

    if (result.view.courses.length === 0) {
      return yield* Console.log("No courses found.");
    }

    yield* Console.log(renderChaoxingCourses(result.view));
  }),
).pipe(Command.withDescription("List Chaoxing courses with class IDs and pending flags."), Command.withAlias("c"));

const WorkList = Command.make(
  "list",
  { courseId: CourseId, clazzId: ClassId, json: JsonFlag },
  Effect.fn("chaoxing.work.list")(function* (input) {
    const feature = yield* ChaoxingFeature;
    const result = yield* feature.listWorks({
      courseId: input.courseId,
      clazzId: Option.getOrUndefined(input.clazzId),
    });

    if (input.json) {
      return yield* printJson(result.raw);
    }

    if (result.view.works.length === 0) {
      return yield* Console.log("No assignments found.");
    }

    yield* Console.log(renderChaoxingWorks(result.view.course.courseId, result.view.works));
  }),
).pipe(Command.withDescription("List assignments for a Chaoxing course."), Command.withAlias("l"));

const WorkTask = Command.make(
  "task",
  {
    url: Argument.String("url").pipe(Argument.withDescription("Assignment task URL from `chaoxing work list`.")),
    json: JsonFlag,
  },
  Effect.fn("chaoxing.work.task")(function* (input) {
    const feature = yield* ChaoxingFeature;
    const result = yield* feature.getWorkTask({ url: input.url });

    if (input.json) {
      return yield* printJson(result.raw);
    }

    yield* Console.log(renderChaoxingWorkTask(result.view));
  }),
).pipe(Command.withDescription("Inspect a Chaoxing assignment task page."), Command.withAlias("t"));

const Work = Command.make("work").pipe(
  Command.withDescription("List and inspect Chaoxing assignments."),
  Command.withAlias("h"),
  Command.withSubcommands([WorkList, WorkTask]),
);

const ExamList = Command.make(
  "list",
  { courseId: CourseId, clazzId: ClassId, json: JsonFlag },
  Effect.fn("chaoxing.exams.list")(function* (input) {
    const feature = yield* ChaoxingFeature;
    const result = yield* feature.listExams({
      courseId: input.courseId,
      clazzId: Option.getOrUndefined(input.clazzId),
    });

    if (input.json) {
      return yield* printJson(result.raw);
    }

    if (result.view.exams.length === 0) {
      return yield* Console.log("No exams found.");
    }

    yield* Console.log(renderChaoxingExams(result.view.course.courseId, result.view.exams));
  }),
).pipe(Command.withDescription("List exams for a Chaoxing course."), Command.withAlias("l"));

const Exams = Command.make("exams").pipe(
  Command.withDescription("List Chaoxing exams."),
  Command.withAlias("e"),
  Command.withSubcommands([ExamList]),
);

const MaterialsList = Command.make(
  "list",
  { courseId: CourseId, clazzId: ClassId, json: JsonFlag },
  Effect.fn("chaoxing.materials.list")(function* (input) {
    const feature = yield* ChaoxingFeature;
    const result = yield* feature.listMaterials({
      courseId: input.courseId,
      clazzId: Option.getOrUndefined(input.clazzId),
    });

    if (input.json) {
      return yield* printJson(result.raw);
    }

    if (result.view.materials.length === 0) {
      return yield* Console.log("No materials found.");
    }

    yield* Console.log(renderChaoxingMaterials(result.view.course.courseId, result.view.materials));
  }),
).pipe(Command.withDescription("List course materials for a Chaoxing course."), Command.withAlias("l"));

const Materials = Command.make("materials").pipe(
  Command.withDescription("List Chaoxing course materials."),
  Command.withAlias("m"),
  Command.withSubcommands([MaterialsList]),
);

const ActivitiesList = Command.make(
  "list",
  { courseId: CourseId, clazzId: ClassId, json: JsonFlag },
  Effect.fn("chaoxing.activities.list")(function* (input) {
    const feature = yield* ChaoxingFeature;
    const result = yield* feature.listActivities({
      courseId: input.courseId,
      clazzId: Option.getOrUndefined(input.clazzId),
    });

    if (input.json) {
      return yield* printJson(result.raw);
    }

    const activities = result.view.activities;
    if (activities.length === 0) {
      return yield* Console.log("No activities found.");
    }

    yield* Console.log(
      [
        "CHAOXING ACTIVITIES",
        renderFields([
          ["Course", result.view.course.courseId],
          ["Total", activities.length],
        ]),
        "",
        renderTable(activities, [
          { header: "ID", value: (row) => row.id },
          { header: "TYPE", value: (row) => row.activeType },
          { header: "STATUS", value: (row) => row.status },
          { header: "TIME", value: (row) => row.nameFour ?? "-" },
          { header: "TITLE", value: (row) => row.nameOne },
        ]),
        "",
        renderListedCount(activities.length, "activity", "activities"),
      ].join("\n"),
    );
  }),
).pipe(Command.withDescription("List course activities for a Chaoxing course."), Command.withAlias("l"));

const Activities = Command.make("activities").pipe(
  Command.withDescription("List Chaoxing course activities."),
  Command.withAlias("a"),
  Command.withSubcommands([ActivitiesList]),
);

export const Chaoxing = Command.make("chaoxing").pipe(
  Command.withDescription("Run Chaoxing-specific workflows such as courses, works, exams, materials, and activities."),
  Command.withAlias("x"),
  Command.withSubcommands([Whoami, Courses, Work, Exams, Materials, Activities]),
);
