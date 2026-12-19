import { Effect, Exit, Schema } from "effect";

import type { BaseVersion, MigratedVersion } from "./schema/version.js";

export const migrate = <S extends Schema.Codec<any, any>>(
  data: unknown,
  version: BaseVersion<S> | MigratedVersion<any, S>,
): Effect.Effect<S["Type"]> =>
  Effect.gen(function* () {
    const codec = Schema.toCodecJson(version.schema);
    const exit = Schema.decodeUnknownExit(codec)(data);

    if (Exit.isSuccess(exit)) {
      return exit.value;
    }

    if ("migrate" in version) {
      const migrated = yield* migrate(data, version.from);

      return version.migrate(migrated);
    }

    if (data !== undefined) {
      yield* Effect.logWarning(exit.cause);
    }

    return version.init;
  });
