import { Cause, Context, Data, Effect, Layer, Optic, Ref, Schema } from "effect";
import { Cookies, HttpClient, type HttpClientError, HttpClientRequest, type HttpClientResponse } from "effect/http";
import { HttpApiClient } from "effect/http-api";

import { AppConfig, type AppConfigState } from "../../config/index.js";
import { makeEducoderHeaders } from "./headers.js";
import { Interfaces } from "./interfaces/index.js";

export interface EducoderApiConfig {
  readonly url?: string | URL | undefined;
  readonly account: string;
  readonly config: AppConfigState;
}

export interface EducoderApiRawResponse {
  readonly request: {
    readonly method: string;
    readonly url: string;
  };
  readonly status: number;
  readonly headers: Readonly<Record<string, string | undefined>>;
  readonly body: string;
}

export class EducoderApiSchemaError extends Data.TaggedError("EducoderApiSchemaError")<{
  readonly message: string;
  readonly cause: Schema.SchemaError;
  readonly rawResponse: EducoderApiRawResponse;
}> {}

const $account = Optic.id<AppConfigState>().key("account");
const LastEducoderResponse = Context.Reference<HttpClientResponse.HttpClientResponse | undefined>(
  "openedu/services/providers/educoder/LastEducoderResponse",
  { defaultValue: () => undefined },
);

const replaceAccountCookies = (state: AppConfigState, account: string, cookies: Cookies.Cookies): AppConfigState => {
  const $$account = $account.optionalKey(account);

  return $$account.modify((saved) =>
    saved === undefined
      ? saved
      : {
          ...saved,
          cookies,
        },
  )(state);
};

const setLastEducoderResponse = (response: HttpClientResponse.HttpClientResponse): Effect.Effect<void> =>
  Effect.withFiber((fiber) =>
    Effect.sync(() => {
      fiber.setContext(Context.add(fiber.context, LastEducoderResponse, response));
    }),
  );

const findSchemaError = (cause: Cause.Cause<unknown>): Schema.SchemaError | undefined => {
  for (const reason of cause.reasons) {
    if (Cause.isFailReason(reason) && Schema.isSchemaError(reason.error)) {
      return reason.error;
    }
  }

  return undefined;
};

const makeRawResponse = (response: HttpClientResponse.HttpClientResponse, body: string): EducoderApiRawResponse => ({
  request: {
    method: response.request.method,
    url: response.request.url,
  },
  status: response.status,
  headers: response.headers,
  body,
});

const makeSchemaErrorMessage = (rawResponse: EducoderApiRawResponse, schemaError: Schema.SchemaError) =>
  [
    "Educoder API response failed schema decoding.",
    `${rawResponse.request.method} ${rawResponse.request.url}`,
    `Status: ${rawResponse.status}`,
    "Response:",
    rawResponse.body,
    "SchemaError:",
    schemaError.message,
  ].join("\n");

const transformSchemaError = <A, E, R>(
  effect: Effect.Effect<A, E, R>,
): Effect.Effect<A, E | EducoderApiSchemaError | HttpClientError.HttpClientError, R> =>
  Effect.catchCause(effect, (cause) => {
    const schemaError = findSchemaError(cause);

    if (schemaError === undefined) {
      return Effect.failCause(cause);
    }

    return Effect.gen(function* () {
      const response = yield* LastEducoderResponse;

      if (response === undefined) {
        return yield* Effect.failCause(cause);
      }

      const body = yield* response.text;
      const rawResponse = makeRawResponse(response, body);

      return yield* new EducoderApiSchemaError({
        message: makeSchemaErrorMessage(rawResponse, schemaError),
        cause: schemaError,
        rawResponse,
      });
    });
  });

export class EducoderApi extends Context.Service<EducoderApi>()("openedu/services/providers/educoder/EducoderApi", {
  make: ({ url: baseUrl, account, config }: EducoderApiConfig) =>
    Effect.gen(function* () {
      const appConfig = yield* AppConfig;
      const httpClient = yield* HttpClient.HttpClient;
      const cookiesRef = yield* Ref.make<ReadonlyArray<Cookies.Cookie>>(config.account[account]?.cookies.cookies ?? []);
      const refreshStoredCookies = (responseCookies: Cookies.Cookies) =>
        Cookies.isEmpty(responseCookies)
          ? Effect.void
          : Ref.get(cookiesRef).pipe(
              Effect.flatMap((stored) =>
                appConfig.update((state) => replaceAccountCookies(state, account, Cookies.fromIterable(stored))),
              ),
            );
      const educoderHttpClient = httpClient.pipe(
        HttpClient.withCookiesRef(cookiesRef),
        HttpClient.tap((response) =>
          Effect.gen(function* () {
            yield* setLastEducoderResponse(response);
            yield* refreshStoredCookies(response.cookies);
          }),
        ),
        HttpClient.mapRequestEffect((request) =>
          Ref.get(cookiesRef).pipe(
            Effect.map((stored) =>
              HttpClientRequest.setHeaders(request, makeEducoderHeaders(request.method, Cookies.fromIterable(stored))),
            ),
          ),
        ),
      );

      return yield* HttpApiClient.makeWith(Interfaces, {
        baseUrl,
        httpClient: educoderHttpClient,
        transformResponse: transformSchemaError,
      });
    }),
}) {
  public static readonly layer = (config: EducoderApiConfig) => Layer.effect(EducoderApi, EducoderApi.make(config));
}
