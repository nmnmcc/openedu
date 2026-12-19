import { Schema } from "effect";

import { defineVersion } from "../version.js";

export const Profile = Schema.Struct({
  url: Schema.URLFromString,
  cookies: Schema.Cookies,
});

export const v1 = defineVersion({
  schema: Schema.Struct({
    profile: Schema.Record(Schema.String.pipe(Schema.check(Schema.isMinLength(1))), Profile),
  }),
  init: {
    profile: {},
  },
});
