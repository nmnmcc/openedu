import { writeFile } from "node:fs/promises";
import path from "node:path";

import { Console, Effect, Option } from "effect";
import { Argument, Command, Flag } from "effect/cli";

import { AppContext } from "../services/context/index.js";
import { ChaoxingFeature } from "../services/features/chaoxing.js";
import { UnsupportedProviderError } from "../services/features/shared.js";
import { renderFields, renderListedCount, renderTable } from "./shared/output.js";

const CourseId = Argument.String("course-id").pipe(Argument.withDescription("Course ID from `courses list`."));
const ClassId = Argument.String("clazz-id").pipe(
  Argument.withDescription("Optional class ID when enrolled in multiple classes."),
  Argument.optional,
);
const JsonFlag = Flag.Boolean("json").pipe(Flag.withDescription("Print raw output as JSON."), Flag.withDefault(false));

const List = Command.make(
  "list",
  { courseId: CourseId, clazzId: ClassId, json: JsonFlag },
  Effect.fn("materials.list")(function* (input) {
    const ctx = yield* AppContext;
    if (ctx.provider !== "chaoxing") {
      return yield* new UnsupportedProviderError({
        provider: ctx.provider,
        operation: "materials.list",
        message: `Course materials are currently implemented for chaoxing accounts (active provider: ${ctx.provider}).`,
      });
    }

    const chaoxing = yield* ChaoxingFeature;
    const result = yield* chaoxing.listMaterials({
      courseId: input.courseId,
      clazzId: Option.getOrUndefined(input.clazzId),
    });

    if (input.json) {
      return yield* Console.log(JSON.stringify(result.raw, null, 2));
    }

    const materials = result.view.materials;
    if (materials.length === 0) {
      return yield* Console.log("No materials found.");
    }

    yield* Console.log(
      [
        "MATERIALS",
        renderFields([
          ["Course", result.view.course.courseId],
          ["Total", materials.length],
        ]),
        "",
        renderTable(materials, [
          { header: "ID", value: (row) => row.id },
          { header: "OBJECT", value: (row) => row.objectId || "-" },
          { header: "TYPE", value: (row) => row.type },
          { header: "SIZE", value: (row) => row.size || "-" },
          { header: "CREATOR", value: (row) => row.creator || "-" },
          { header: "UPDATED", value: (row) => row.updatedAt || "-" },
          { header: "NAME", value: (row) => row.name },
        ]),
        "",
        renderListedCount(materials.length, "material"),
      ].join("\n"),
    );
  }),
).pipe(Command.withDescription("List downloadable materials in a course."), Command.withAlias("l"));

const Download = Command.make(
  "download",
  {
    objectId: Argument.String("object-id").pipe(
      Argument.withDescription("Material objectId shown by `materials list`."),
    ),
    output: Flag.Path("output").pipe(
      Flag.withDescription("Output file path. Defaults to the remote filename in the current directory."),
      Flag.withAlias("o"),
      Flag.optional,
    ),
  },
  Effect.fn("materials.download")(function* (input) {
    const ctx = yield* AppContext;
    if (ctx.provider !== "chaoxing") {
      return yield* new UnsupportedProviderError({
        provider: ctx.provider,
        operation: "materials.download",
        message: `Material download is currently implemented for chaoxing accounts (active provider: ${ctx.provider}).`,
      });
    }

    const chaoxing = yield* ChaoxingFeature;
    const result = yield* chaoxing.downloadMaterial({ objectId: input.objectId });
    const targetPath = Option.getOrElse(input.output, () => path.join(process.cwd(), result.view.status.filename));

    yield* Effect.tryPromise(() => writeFile(targetPath, result.view.bytes));
    yield* Console.log(
      [
        "MATERIAL DOWNLOADED",
        renderFields([
          ["File", result.view.status.filename],
          ["Bytes", result.view.bytes.byteLength],
          ["Saved", targetPath],
        ]),
      ].join("\n"),
    );
  }),
).pipe(Command.withDescription("Download a course material by objectId."), Command.withAlias("d"));

export const Materials = Command.make("materials").pipe(
  Command.withDescription("List and download course materials."),
  Command.withAlias("m"),
  Command.withSubcommands([List, Download]),
);
