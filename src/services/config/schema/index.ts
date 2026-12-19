import { Schema } from "effect";

export const ProviderSchema = Schema.Literals(["educoder", "chaoxing"]);
export type Provider = typeof ProviderSchema.Type;

export const AccountSchema = Schema.Struct({
  provider: ProviderSchema,
  url: Schema.URLFromString,
  cookies: Schema.Cookies,
});

export const AppConfigSchema = Schema.Struct({
  account: Schema.Record(Schema.String.pipe(Schema.check(Schema.isMinLength(1))), AccountSchema),
});

export const EmptyAppConfig: typeof AppConfigSchema.Type = {
  account: {},
};
