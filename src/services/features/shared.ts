import { Data } from "effect";
import type { Effect, Schema } from "effect";
import type { HttpClientError } from "effect/http";
import type { HttpApiEndpoint, HttpApiGroup } from "effect/http-api";

import type { AppConfigError, Provider } from "../config/index.js";
import type { EducoderApiSchemaError } from "../providers/educoder/index.js";
import type { Interfaces } from "../providers/educoder/interfaces/index.js";

export class UnsupportedProviderError extends Data.TaggedError("UnsupportedProviderError")<{
  readonly provider: Provider;
  readonly operation: string;
  readonly message: string;
}> {}

export type EducoderApiError =
  | AppConfigError
  | HttpClientError.HttpClientError
  | Schema.SchemaError
  | EducoderApiSchemaError;

export type FeatureResult<Raw, View> = {
  readonly raw: Raw;
  readonly view: View;
};

type EducoderApiGroups = (typeof Interfaces.groups)[keyof typeof Interfaces.groups];
type EducoderApiGroupIdentifier = HttpApiGroup.Identifier<EducoderApiGroups>;
type EducoderApiGroup<GroupIdentifier extends EducoderApiGroupIdentifier> = HttpApiGroup.WithIdentifier<
  EducoderApiGroups,
  GroupIdentifier
>;
type EducoderApiEndpoint<GroupIdentifier extends EducoderApiGroupIdentifier> = HttpApiGroup.Endpoints<
  EducoderApiGroup<GroupIdentifier>
>;

export type EducoderApiResponse<
  GroupIdentifier extends EducoderApiGroupIdentifier,
  EndpointIdentifier extends HttpApiEndpoint.Identifier<EducoderApiEndpoint<GroupIdentifier>>,
> = HttpApiEndpoint.SuccessWithIdentifier<EducoderApiEndpoint<GroupIdentifier>, EndpointIdentifier>;

export type FeatureWorkflow<Input, Raw, View, Error = EducoderApiError> = (
  input: Input,
) => Effect.Effect<FeatureResult<Raw, View>, Error>;
