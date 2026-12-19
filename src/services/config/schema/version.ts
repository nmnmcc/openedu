import type { Schema } from "effect";

export type BaseVersion<S extends Schema.Codec<any, any>> = {
  readonly from?: undefined;
  readonly schema: S;
  readonly init: S["Type"];
};

export type MigratedVersion<F extends Version, S extends Schema.Codec<any, any>> = {
  readonly from: F;
  readonly schema: S;
  readonly migrate: (previous: F["schema"]["Type"]) => S["Type"];
};

export type Version<F extends Version<any, any> = any, S extends Schema.Codec<any, any> = Schema.Codec<any, any>> =
  | BaseVersion<S>
  | MigratedVersion<F, S>;

export function defineVersion<S extends Schema.Codec<any, any>>(version: BaseVersion<S>): BaseVersion<S>;
export function defineVersion<F extends Version<any, any>, S extends Schema.Codec<any, any>>(
  version: MigratedVersion<F, S>,
): MigratedVersion<F, S>;
export function defineVersion<F extends Version<any, any>, S extends Schema.Codec<any, any>>(version: Version<F, S>) {
  return version;
}
