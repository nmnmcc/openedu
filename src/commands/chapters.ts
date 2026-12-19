import { Console, Effect, Option } from "effect";
import { Argument, Command, Flag } from "effect/cli";

import { AppContext } from "../services/context/index.js";
import { ChaoxingFeature } from "../services/features/chaoxing.js";
import { UnsupportedProviderError } from "../services/features/shared.js";
import { renderFields, renderListedCount, renderTable } from "./shared/output.js";

const CourseId = Argument.String("course-id").pipe(Argument.withDescription("Course ID from `courses list`."));
const ClassId = Argument.String("clazz-id").pipe(
  Argument.withDescription("Optional class ID when enrolled in multiple classes."),
  Argument.optional,
);
const JsonFlag = Flag.Boolean("json").pipe(Flag.withDescription("Print raw output as JSON."), Flag.withDefault(false));

const List = Command.make(
  "list",
  { courseId: CourseId, clazzId: ClassId, json: JsonFlag },
  Effect.fn("chapters.list")(function* (input) {
    const ctx = yield* AppContext;
    if (ctx.provider !== "chaoxing") {
      return yield* new UnsupportedProviderError({
        provider: ctx.provider,
        operation: "chapters.list",
        message: `Chapters are currently implemented for chaoxing accounts (active provider: ${ctx.provider}). Use \`courses modules\` for educoder.`,
      });
    }

    const chaoxing = yield* ChaoxingFeature;
    const result = yield* chaoxing.listChapters({
      courseId: input.courseId,
      clazzId: Option.getOrUndefined(input.clazzId),
    });

    if (input.json) {
      return yield* Console.log(JSON.stringify(result.raw, null, 2));
    }

    const chapters = result.view.chapters;
    if (chapters.length === 0) {
      return yield* Console.log("No chapters found.");
    }

    yield* Console.log(
      [
        "CHAPTERS",
        renderFields([
          ["Course", result.view.course.courseId],
          ["Total", chapters.length],
        ]),
        "",
        renderTable(chapters, [
          { header: "KNOWLEDGE", value: (row) => row.knowledgeId },
          { header: "UNFINISHED", value: (row) => row.unfinishedJobs },
          { header: "TITLE", value: (row) => row.title },
        ]),
        "",
        renderListedCount(chapters.length, "chapter"),
      ].join("\n"),
    );
  }),
).pipe(Command.withDescription("List course chapters and unfinished task counts."), Command.withAlias("l"));

const Tasks = Command.make(
  "tasks",
  {
    courseId: CourseId,
    knowledgeId: Argument.String("knowledge-id").pipe(
      Argument.withDescription("Chapter knowledgeId shown by `chapters list`."),
    ),
    clazzId: ClassId,
    json: JsonFlag,
  },
  Effect.fn("chapters.tasks")(function* (input) {
    const ctx = yield* AppContext;
    if (ctx.provider !== "chaoxing") {
      return yield* new UnsupportedProviderError({
        provider: ctx.provider,
        operation: "chapters.tasks",
        message: `Chapter tasks are currently implemented for chaoxing accounts (active provider: ${ctx.provider}).`,
      });
    }

    const chaoxing = yield* ChaoxingFeature;
    const result = yield* chaoxing.listChapterTasks({
      courseId: input.courseId,
      knowledgeId: input.knowledgeId,
      clazzId: Option.getOrUndefined(input.clazzId),
    });

    if (input.json) {
      return yield* Console.log(JSON.stringify(result.raw, null, 2));
    }

    const tasks = result.view.tasks;
    if (tasks.length === 0) {
      return yield* Console.log("No chapter tasks found.");
    }

    yield* Console.log(
      [
        "CHAPTER TASKS",
        renderFields([
          ["Course", result.view.course.courseId],
          ["Knowledge", result.view.knowledgeId],
        ]),
        "",
        renderTable(tasks, [
          { header: "TYPE", value: (row) => row.type },
          { header: "JOB", value: (row) => (row.job ? "yes" : "no") },
          { header: "PASSED", value: (row) => (row.passed ? "yes" : "no") },
          { header: "OBJECT", value: (row) => row.objectId ?? "-" },
          { header: "NAME", value: (row) => row.name || "-" },
        ]),
        "",
        renderListedCount(tasks.length, "task"),
      ].join("\n"),
    );
  }),
).pipe(Command.withDescription("List task points inside a course chapter."), Command.withAlias("t"));

export const Chapters = Command.make("chapters").pipe(
  Command.withDescription("Inspect course chapters and task points."),
  Command.withAlias("k"),
  Command.withSubcommands([List, Tasks]),
);
