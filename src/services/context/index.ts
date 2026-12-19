import { Context } from "effect";
import type { Effect, Schema } from "effect";
import type { HttpClientError } from "effect/http";

import type { AppConfigError, AppConfigState, Provider } from "../config/index.js";
import type { ChaoxingApiError } from "../providers/chaoxing/index.js";
import type { ChaoxingUserInfoResponse } from "../providers/chaoxing/interfaces/sso.js";
import type { User } from "../providers/educoder/interfaces/groups/user.js";

export type AppContextShape = {
  readonly provider: Provider;
  readonly url: string;
  readonly account: string;
  readonly config: AppConfigState;
  readonly educoderUser: Effect.Effect<User, AppConfigError | HttpClientError.HttpClientError | Schema.SchemaError>;
  readonly chaoxingUser: Effect.Effect<ChaoxingUserInfoResponse, ChaoxingApiError>;
};

export class AppContext extends Context.Service<AppContext, AppContextShape>()("openedu/services/context/AppContext") {}
