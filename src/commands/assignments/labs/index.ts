import { Command } from "effect/cli";

import { LabSubcommands } from "./subcommands.js";

export const Labs = Command.make("labs").pipe(
  Command.withDescription(
    "Work with lab assignments: challenges, task context, repository files, evaluation, and runtime.",
  ),
  Command.withExamples([
    {
      command: "open-educoder assignments labs challenges 109348 3487324",
      description: "List challenge indexes and IDs",
    },
    {
      command: "open-educoder assignments labs choices 109348 421759",
      description: "Show objective questions and options",
    },
    {
      command: "open-educoder assignments labs task 109348 3487324 --challenge-index 1",
      description: "Resolve and show a task without manually finding task-id",
    },
    {
      command: "open-educoder assignments labs learning 109348 3487324 --challenge-index 1",
      description: "Show one challenge's learning content",
    },
    {
      command: "open-educoder assignments labs evaluate 109348 3487324 case1/code.sh --poll --challenge-index 1",
      description: "Evaluate saved remote code and wait for the result",
    },
    {
      command: "open-educoder assignments labs repository 109348 3487324 --path case1",
      description: "Browse repository contents under a path",
    },
  ]),
  Command.withAlias("b"),
  Command.withSubcommands(LabSubcommands),
);
