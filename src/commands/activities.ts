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
  Effect.fn("activities.list")(function* (input) {
    const ctx = yield* AppContext;
    if (ctx.provider !== "chaoxing") {
      return yield* new UnsupportedProviderError({
        provider: ctx.provider,
        operation: "activities.list",
        message: `Course activities are currently implemented for chaoxing accounts (active provider: ${ctx.provider}).`,
      });
    }

    const chaoxing = yield* ChaoxingFeature;
    const result = yield* chaoxing.listActivities({
      courseId: input.courseId,
      clazzId: Option.getOrUndefined(input.clazzId),
    });

    if (input.json) {
      return yield* Console.log(JSON.stringify(result.raw, null, 2));
    }

    const activities = result.view.activities;
    if (activities.length === 0) {
      return yield* Console.log("No activities found.");
    }

    yield* Console.log(
      [
        "ACTIVITIES",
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
).pipe(Command.withDescription("List course activities and practice tasks."), Command.withAlias("l"));

const Info = Command.make(
  "info",
  {
    courseId: CourseId,
    activityId: Argument.String("activity-id").pipe(
      Argument.withDescription("Activity ID shown by `activities list`."),
    ),
    clazzId: ClassId,
    json: JsonFlag,
  },
  Effect.fn("activities.info")(function* (input) {
    const ctx = yield* AppContext;
    if (ctx.provider !== "chaoxing") {
      return yield* new UnsupportedProviderError({
        provider: ctx.provider,
        operation: "activities.info",
        message: `Activity detail is currently implemented for chaoxing accounts (active provider: ${ctx.provider}).`,
      });
    }

    const chaoxing = yield* ChaoxingFeature;
    const result = yield* chaoxing.getActivityInfo({
      courseId: input.courseId,
      activityId: input.activityId,
      clazzId: Option.getOrUndefined(input.clazzId),
    });

    if (input.json) {
      return yield* Console.log(JSON.stringify(result.raw, null, 2));
    }

    const data = result.view;
    yield* Console.log(
      [
        "ACTIVITY",
        renderFields([
          ["Title", data.title],
          ["Start", data.startTime ?? "-"],
          ["End", data.endTime ?? "-"],
          ["Score", data.answerScore ?? "-"],
          ["Attempts", `${data.answerCount ?? 0}/${data.answerCountLimit ?? "-"}`],
          ["Remaining", data.remainAnswerCount ?? "-"],
          ["Requirement", data.requirement],
        ]),
      ].join("\n"),
    );
  }),
).pipe(Command.withDescription("Show AI-evaluate activity requirement and score."), Command.withAlias("i"));

export const Activities = Command.make("activities").pipe(
  Command.withDescription("Inspect course activities and AI practice tasks."),
  Command.withAlias("v"),
  Command.withSubcommands([List, Info]),
);
