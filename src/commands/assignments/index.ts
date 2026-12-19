import { Console, Effect } from "effect";
import { Argument, Command, Flag } from "effect/cli";

import { AppContext } from "../../services/context/index.js";
import { ChaoxingFeature } from "../../services/features/chaoxing.js";
import { UnsupportedProviderError } from "../../services/features/shared.js";
import { renderFields } from "../shared/output.js";
import { Common } from "./common/index.js";
import { Labs } from "./labs/index.js";
import { List } from "./list.js";

const Info = Command.make(
  "info",
  {
    url: Argument.String("url").pipe(
      Argument.withDescription("Chaoxing assignment task URL shown by `assignments list`."),
    ),
    json: Flag.Boolean("json").pipe(Flag.withDescription("Print task details as JSON."), Flag.withDefault(false)),
  },
  Effect.fn("assignments.info")(function* (input) {
    const ctx = yield* AppContext;
    if (ctx.provider !== "chaoxing") {
      return yield* new UnsupportedProviderError({
        provider: ctx.provider,
        operation: "assignments.info",
        message: `Use \`openedu assignments common info\` or \`openedu assignments labs task\` for ${ctx.provider} accounts.`,
      });
    }

    const chaoxing = yield* ChaoxingFeature;
    const result = yield* chaoxing.getWorkTask({ url: input.url });

    if (input.json) {
      return yield* Console.log(JSON.stringify(result.raw, null, 2));
    }

    const task = result.view;
    yield* Console.log(
      [
        "ASSIGNMENT TASK",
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
      ].join("\n"),
    );
  }),
).pipe(Command.withDescription("Inspect one Chaoxing assignment task by URL."), Command.withAlias("i"));

export const Assignments = Command.make("assignments").pipe(
  Command.withDescription("Find assignment IDs and work with Educoder or Chaoxing assignments."),
  Command.withExamples([
    {
      command: "openedu assignments list 109348 --type all",
      description: "List assignments for an Educoder or Chaoxing course",
    },
    {
      command: "openedu assignments info 'https://mooc1.chaoxing.com/mooc-ans/mooc2/work/task?...'",
      description: "Inspect a Chaoxing assignment task",
    },
    {
      command: "openedu assignments common work 109348 3487339",
      description: "Check an Educoder common assignment work summary",
    },
    {
      command: "openedu assignments labs challenges 109348 3487324",
      description: "List Educoder lab challenges for one assignment",
    },
  ]),
  Command.withAlias("a"),
  Command.withSubcommands([List, Info, Common, Labs]),
);
