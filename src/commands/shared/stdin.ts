import { Buffer } from "node:buffer";
import { stdin } from "node:process";

import { Array, Effect, Stream } from "effect";

export const readStdinText = <E>(onError: (error: unknown) => E) =>
  Stream.suspend(() => {
    stdin.setEncoding("utf8");

    return Stream.fromAsyncIterable(stdin, onError).pipe(Stream.map((chunk) => Buffer.from(chunk).toString("utf-8")));
  }).pipe(Stream.runCollect, Effect.map(Array.join("")));
