import { Schema } from "effect";

import { defineVersion } from "../version.js";
import { v2 } from "./v2.js";

export const Provider = Schema.Literals(["educoder", "chaoxing"]);
export type Provider = typeof Provider.Type;

export const Account = Schema.Struct({
  provider: Provider,
  url: Schema.URLFromString,
  cookies: Schema.Cookies,
});

export const v3 = defineVersion({
  from: v2,
  schema: Schema.Struct({
    account: Schema.Record(Schema.String.pipe(Schema.check(Schema.isMinLength(1))), Account),
  }),
  migrate: (previous) => ({
    account: Object.fromEntries(
      Object.entries(previous.account).map(([name, account]) => [
        name,
        {
          provider: "educoder" as const,
          url: account.url,
          cookies: account.cookies,
        },
      ]),
    ),
  }),
});
