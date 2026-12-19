import path from "node:path";

import {
  Context,
  Data,
  Effect,
  Equal,
  FileSystem,
  JsonSchema,
  Layer,
  type PlatformError,
  Schema,
  Semaphore,
} from "effect";

import { AppConfigSchema, EmptyAppConfig } from "./schema/index.js";

export { AppConfigSchema, EmptyAppConfig, ProviderSchema, type Provider } from "./schema/index.js";

const CONFIG = "config.json";
const SCHEMA = "./schema.json" as const;

const AppConfigFileSchema = Schema.Struct({
  $schema: Schema.Literal(SCHEMA),
  ...AppConfigSchema.fields,
});

export type AppConfigState = typeof AppConfigSchema.Type;

export class ConfigParseError extends Data.TaggedError("ConfigParseError")<{
  readonly path: string;
  readonly cause: unknown;
}> {}

export type AppConfigError = PlatformError.PlatformError | Schema.SchemaError | ConfigParseError;

export type AppConfigShape = {
  readonly read: Effect.Effect<AppConfigState, AppConfigError>;
  readonly write: (next: AppConfigState) => Effect.Effect<void, AppConfigError>;
  readonly update: (f: (state: AppConfigState) => AppConfigState) => Effect.Effect<AppConfigState, AppConfigError>;
};

const readJson = (fs: FileSystem.FileSystem, location: string): Effect.Effect<unknown, AppConfigError> =>
  fs.readFileString(location).pipe(
    Effect.flatMap((content) =>
      content.trim() === ""
        ? Effect.undefined
        : Effect.try({
            try: (): unknown => JSON.parse(content),
            catch: (cause) => new ConfigParseError({ path: location, cause }),
          }),
    ),
  );

const formatJson = (value: unknown) => `${JSON.stringify(value, null, "\t")}\n`;

const writeJson = (fs: FileSystem.FileSystem, location: string, value: unknown) =>
  fs.writeFileString(location, formatJson(value));

const makeJsonSchema = () => {
  const { schema, definitions: $defs } = Schema.toJsonSchemaDocument(AppConfigFileSchema);

  return {
    $schema: JsonSchema.META_SCHEMA_URI_DRAFT_2020_12,
    ...schema,
    $defs,
  };
};

export class AppConfig extends Context.Service<AppConfig, AppConfigShape>()("openedu/services/config/AppConfig", {
  make: Effect.fn("services.config.make")(function* (directory: string) {
    const fs = yield* FileSystem.FileSystem;
    const location = path.join(directory, CONFIG);
    const schemaLocation = path.join(directory, SCHEMA);
    const codec = Schema.toCodecJson(AppConfigSchema);
    const fileCodec = Schema.toCodecJson(AppConfigFileSchema);
    const storeLock = yield* Semaphore.make(1);

    if (!(yield* fs.exists(directory))) {
      yield* fs.makeDirectory(directory, { recursive: true });
    }

    yield* writeJson(fs, schemaLocation, makeJsonSchema());

    if (!(yield* fs.exists(location))) {
      yield* writeJson(
        fs,
        location,
        yield* Schema.encodeUnknownEffect(fileCodec)({ ...EmptyAppConfig, $schema: SCHEMA }),
      );
    }

    const raw = yield* readJson(fs, location);
    const state = raw === undefined ? EmptyAppConfig : yield* Schema.decodeUnknownEffect(codec)(raw);
    const encoded = yield* Schema.encodeUnknownEffect(fileCodec)({ ...state, $schema: SCHEMA });

    if (!Equal.equals(raw, encoded)) {
      yield* writeJson(fs, location, encoded);
    }

    const readState = readJson(fs, location).pipe(Effect.flatMap(Schema.decodeUnknownEffect(codec)));
    const writeState = (next: AppConfigState) =>
      Schema.encodeUnknownEffect(fileCodec)({ ...next, $schema: SCHEMA }).pipe(
        Effect.flatMap((value) => writeJson(fs, location, value)),
      );
    const updateState = (f: (state: AppConfigState) => AppConfigState) =>
      storeLock.withPermit(
        Effect.gen(function* () {
          const current = yield* readState;
          const next = f(current);

          if (!Equal.equals(next, current)) {
            yield* writeState(next);
          }

          return next;
        }),
      );

    return {
      read: storeLock.withPermit(readState),
      write: (next: AppConfigState) => storeLock.withPermit(writeState(next)),
      update: updateState,
    };
  }),
}) {
  public static readonly layer = (directory: string) => Layer.effect(AppConfig, AppConfig.make(directory));
}
