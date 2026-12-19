import { Context } from "effect";
import type { Effect, Schema } from "effect";
import type { HttpClientError } from "effect/http";

import type { AppConfigError, AppConfigState } from "../config/index.js";
import type { User } from "../educoder-api/interfaces/groups/user.js";

export type AppContextShape = {
  readonly url: string;
  readonly account: string;
  readonly config: AppConfigState;
  readonly user: Effect.Effect<User, AppConfigError | HttpClientError.HttpClientError | Schema.SchemaError>;
};

export class AppContext extends Context.Service<AppContext, AppContextShape>()(
  "open-educoder/services/context/AppContext",
) {}
