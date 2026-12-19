import { Console, Effect } from "effect";
import { Argument, Command, Flag } from "effect/cli";

import { AccountFeature, DefaultAccountName } from "../services/features/account.js";
import { record, renderFields, renderListedCount, renderTable } from "./shared/output.js";

const renderAccounts = (view: unknown) => {
  const root = record(view);
  const accounts = Object.entries(record(root["accounts"])).map(([name, accountValue]) => ({
    name,
    account: record(accountValue),
  }));

  return [
    "ACCOUNTS",
    renderFields([["Current", root["current"]]]),
    "",
    renderTable(accounts, [
      { header: "ACCOUNT", value: (row) => row.name },
      { header: "PROVIDER", value: (row) => row.account["provider"] },
      { header: "CURRENT", value: (row) => row.account["current"] },
      { header: "URL", value: (row) => row.account["url"] },
    ]),
    "",
    renderListedCount(accounts.length, "account"),
  ].join("\n");
};

const List = Command.make(
  "list",
  {
    json: Flag.Boolean("json").pipe(Flag.withDescription("Print saved accounts as JSON."), Flag.withDefault(false)),
  },
  Effect.fn("account.list")(function* (input) {
    const accountFeature = yield* AccountFeature;
    const result = yield* accountFeature.list;

    if (input.json) {
      return yield* Console.log(JSON.stringify(result.raw, null, 2));
    }

    if (result.raw.length === 0) {
      return yield* Console.log("No accounts found.");
    }

    yield* Console.log(renderAccounts(result.view));
  }),
).pipe(
  Command.withDescription("List saved accounts and mark the active account."),
  Command.withExamples([
    { command: "openedu accounts list", description: "List saved accounts" },
    {
      command: "openedu accounts list --json",
      description: "Print all accounts in machine-readable format",
    },
  ]),
  Command.withAlias("l"),
);

const Add = Command.make(
  "add",
  {
    username: Flag.String("username").pipe(
      Flag.withDescription("Username, phone number, or login account."),
      Flag.withAlias("u"),
    ),
    password: Flag.String("password").pipe(Flag.withDescription("Password for the account."), Flag.withAlias("p")),
    name: Argument.String("name").pipe(
      Argument.withDescription("Local account name to save."),
      Argument.withDefault(DefaultAccountName),
    ),
  },
  Effect.fn("account.add")(function* (input) {
    const accountFeature = yield* AccountFeature;
    const result = yield* accountFeature.add({
      username: input.username,
      password: input.password,
      name: input.name,
    });

    yield* Console.log(result.view.message);
  }),
).pipe(
  Command.withDescription("Log in and save the returned session as a local account."),
  Command.withExamples([
    {
      command: 'openedu accounts add --username "$EDUCODER_USERNAME" --password "$EDUCODER_PASSWORD"',
      description: "Create or refresh the default account",
    },
    {
      command: 'openedu accounts add --username "$EDUCODER_USERNAME" --password "$EDUCODER_PASSWORD" lab',
      description: "Save another login under a custom account name",
    },
  ]),
  Command.withAlias("a"),
);

const Remove = Command.make(
  "remove",
  {
    name: Argument.String("name").pipe(Argument.withDescription("Saved account name to remove.")),
  },
  Effect.fn("account.remove")(function* (input) {
    const accountFeature = yield* AccountFeature;
    const result = yield* accountFeature.remove({ name: input.name });

    yield* Console.log(result.view.message);
  }),
).pipe(
  Command.withDescription("Remove a saved account and its stored session cookies."),
  Command.withExamples([
    { command: "openedu accounts remove default", description: "Delete the default account" },
    { command: "openedu accounts remove lab", description: "Delete a named account" },
  ]),
  Command.withAlias("R"),
);

export const Accounts = Command.make("accounts").pipe(
  Command.withDescription("Add, list, and remove local Educoder and Chaoxing accounts."),
  Command.withExamples([
    { command: "openedu accounts list", description: "List saved accounts" },
    {
      command: 'openedu accounts add --username "$EDUCODER_USERNAME" --password "$EDUCODER_PASSWORD" default',
      description: "Log in and save cookies for the default account",
    },
    { command: "openedu accounts remove old-account", description: "Delete a saved account" },
  ]),
  Command.withAlias("u"),
  Command.withSubcommands([List, Add, Remove]),
);
