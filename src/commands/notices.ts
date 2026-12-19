import { Console, Effect } from "effect";
import { Command, Flag } from "effect/cli";

import { AppContext } from "../services/context/index.js";
import { ChaoxingFeature } from "../services/features/chaoxing.js";
import { UnsupportedProviderError } from "../services/features/shared.js";
import { renderFields, renderListedCount, renderTable } from "./shared/output.js";

const PositiveInteger = (name: string) =>
  Flag.Int(name).pipe(
    Flag.filter(
      (value) => value >= 1,
      (value) => `${name} must be greater than or equal to 1, got ${value}`,
    ),
  );

const List = Command.make(
  "list",
  {
    page: PositiveInteger("page").pipe(Flag.withDescription("Page number to fetch."), Flag.withDefault(1)),
    size: PositiveInteger("size").pipe(Flag.withDescription("Notices per page."), Flag.withDefault(20)),
    type: Flag.Int("type").pipe(Flag.withDescription("Notice folder type code."), Flag.withDefault(2)),
    json: Flag.Boolean("json").pipe(Flag.withDescription("Print raw notices as JSON."), Flag.withDefault(false)),
  },
  Effect.fn("notices.list")(function* (input) {
    const ctx = yield* AppContext;
    if (ctx.provider !== "chaoxing") {
      return yield* new UnsupportedProviderError({
        provider: ctx.provider,
        operation: "notices.list",
        message: `Inbox notices are currently implemented for chaoxing accounts (active provider: ${ctx.provider}).`,
      });
    }

    const chaoxing = yield* ChaoxingFeature;
    const result = yield* chaoxing.listNotices({
      page: input.page,
      size: input.size,
      type: input.type,
    });

    if (input.json) {
      return yield* Console.log(JSON.stringify(result.raw, null, 2));
    }

    const items = result.view;
    if (items.length === 0) {
      return yield* Console.log("No notices found.");
    }

    yield* Console.log(
      [
        "NOTICES",
        renderFields([
          ["Provider", ctx.provider],
          ["Page", input.page],
        ]),
        "",
        renderTable(items, [
          { header: "TIME", value: (row) => row.sendTime ?? "-" },
          { header: "FROM", value: (row) => row.createrName ?? "-" },
          { header: "READ", value: (row) => (row.isread === 1 ? "yes" : "no") },
          { header: "TITLE", value: (row) => row.title },
          { header: "TAG", value: (row) => row.tag ?? "-" },
        ]),
        "",
        renderListedCount(items.length, "notice"),
      ].join("\n"),
    );
  }),
).pipe(Command.withDescription("List inbox notifications and deadlines."), Command.withAlias("l"));

export const Notices = Command.make("notices").pipe(
  Command.withDescription("List learning notifications and announcements."),
  Command.withAlias("n"),
  Command.withSubcommands([List]),
);
