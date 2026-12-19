import { Console, Effect } from "effect";
import { Command, Flag } from "effect/cli";

import { AppContext } from "../../services/context/index.js";
import { CommonAssignmentFeature } from "../../services/features/assignments/common.js";
import { LabAssignmentFeature } from "../../services/features/assignments/lab.js";
import { ChaoxingFeature } from "../../services/features/chaoxing.js";
import { renderChaoxingWorks } from "../shared/chaoxing.js";
import { AssignmentSortByChoices, CourseId, PositiveInteger, SortDirectionChoices } from "./flags.js";
import { renderCommonAssignments, renderLabAssignments } from "./render.js";
import { optionToUndefined, printJson } from "./shared.js";

const AssignmentListTypeChoices = ["common", "lab", "all"] as const;

export const List = Command.make(
  "list",
  {
    courseId: CourseId,
    type: Flag.Literals("type", AssignmentListTypeChoices).pipe(
      Flag.withDescription("Assignment type to list: common, lab, or all."),
      Flag.withDefault("all"),
    ),
    category: PositiveInteger("category").pipe(
      Flag.withDescription("Course module category ID from `courses modules`."),
      Flag.optional,
    ),
    status: Flag.Int("status").pipe(Flag.withDescription("Educoder assignment status code."), Flag.withDefault(0)),
    page: PositiveInteger("page").pipe(Flag.withDescription("Page number to fetch."), Flag.withDefault(1)),
    limit: PositiveInteger("limit").pipe(Flag.withDescription("Assignments per page."), Flag.withDefault(20)),
    order: Flag.Int("order").pipe(
      Flag.withDescription("Educoder ordering code to pass through to the list API."),
      Flag.optional,
    ),
    search: Flag.String("search").pipe(Flag.withDescription("Keyword to search in assignment names."), Flag.optional),
    sortBy: Flag.Literals("sort-by", AssignmentSortByChoices).pipe(
      Flag.withDescription("Field used to sort assignments."),
      Flag.optional,
    ),
    sortDirection: Flag.Literals("sort-direction", SortDirectionChoices).pipe(
      Flag.withDescription("Sort direction."),
      Flag.optional,
    ),
    json: Flag.Boolean("json").pipe(
      Flag.withDescription("Print raw common/lab responses as JSON."),
      Flag.withDefault(false),
    ),
  },
  Effect.fn("assignments.list")(function* (input) {
    const ctx = yield* AppContext;
    if (ctx.provider === "chaoxing") {
      const chaoxingFeature = yield* ChaoxingFeature;
      const result = yield* chaoxingFeature.listWorks({ courseId: input.courseId });

      if (input.json) {
        return yield* printJson(result.raw);
      }

      if (result.view.works.length === 0) {
        return yield* Console.log("No assignments found.");
      }

      return yield* Console.log(renderChaoxingWorks(result.view.course.courseId, result.view.works));
    }

    const commonFeature = yield* CommonAssignmentFeature;
    const labFeature = yield* LabAssignmentFeature;
    const request = {
      courseId: input.courseId,
      category: optionToUndefined(input.category),
      status: input.status,
      page: input.page,
      limit: input.limit,
      order: optionToUndefined(input.order),
      search: optionToUndefined(input.search),
      sortBy: optionToUndefined(input.sortBy),
      sortDirection: optionToUndefined(input.sortDirection),
    };
    const common = input.type === "common" || input.type === "all" ? yield* commonFeature.list(request) : null;
    const lab = input.type === "lab" || input.type === "all" ? yield* labFeature.list(request) : null;

    if (input.json) {
      return yield* printJson({
        common: common?.raw ?? null,
        lab: lab?.raw ?? null,
      });
    }

    const sections = [
      common === null ? null : renderCommonAssignments(input.courseId, common.view),
      lab === null ? null : renderLabAssignments(input.courseId, lab.view),
    ].filter((section): section is string => section !== null && section.length >= 1);

    yield* Console.log(sections.length >= 1 ? sections.join("\n\n") : "没有作业 / No assignments found.");
  }),
).pipe(
  Command.withDescription("List assignments in a course and show IDs with next command templates."),
  Command.withExamples([
    {
      command: "openedu assignments list 109348 --type all",
      description: "List all assignment types and show copyable next commands",
    },
    {
      command: "openedu a l 109348 --type lab --limit 5",
      description: "List lab assignments only",
    },
  ]),
  Command.withAlias("l"),
);
