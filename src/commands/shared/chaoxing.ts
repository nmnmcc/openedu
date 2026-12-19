import type { ChaoxingCourseListView } from "../../services/features/chaoxing.js";
import type { ChaoxingExamItem, ChaoxingWorkItem } from "../../services/providers/chaoxing/parsers.js";
import { renderFields, renderListedCount, renderTable } from "./output.js";

export const renderChaoxingCourses = (view: ChaoxingCourseListView) =>
  [
    "COURSES",
    renderFields([
      ["Provider", "chaoxing"],
      ["Total", view.total],
    ]),
    "",
    renderTable(view.courses, [
      { header: "COURSE", value: (row) => row.courseId },
      { header: "CLASS", value: (row) => row.clazzId },
      { header: "STATE", value: (row) => row.status },
      {
        header: "PENDING",
        value: (row) =>
          [row.hasWorkMsg ? "work" : null, row.hasExamMsg ? "exam" : null, row.hasCourseDataMsg ? "data" : null]
            .filter((item): item is string => item !== null)
            .join(",") || "-",
      },
      { header: "TEACHER", value: (row) => row.teacher },
      { header: "CLASS NAME", value: (row) => row.clazzName },
      { header: "NAME", value: (row) => row.name },
    ]),
    "",
    renderListedCount(view.courses.length, "course"),
  ].join("\n");

export const renderChaoxingWorks = (courseId: string, works: ReadonlyArray<ChaoxingWorkItem>) =>
  [
    "ASSIGNMENTS",
    renderFields([
      ["Provider", "chaoxing"],
      ["Course", courseId],
      ["Total", works.length],
    ]),
    "",
    renderTable(works, [
      { header: "ID", value: (row) => row.workId ?? "-" },
      { header: "STATUS", value: (row) => row.status || "-" },
      { header: "REMAINING", value: (row) => row.remaining || "-" },
      { header: "TITLE", value: (row) => row.title },
      { header: "URL", value: (row) => row.url || "-" },
    ]),
    "",
    renderListedCount(works.length, "assignment"),
  ].join("\n");

export const renderChaoxingExams = (courseId: string, exams: ReadonlyArray<ChaoxingExamItem>) =>
  [
    "EXAMS",
    renderFields([
      ["Provider", "chaoxing"],
      ["Course", courseId],
      ["Total", exams.length],
    ]),
    "",
    renderTable(exams, [
      { header: "EXAM", value: (row) => row.examId ?? "-" },
      { header: "STATUS", value: (row) => row.status || "-" },
      { header: "REMAINING", value: (row) => row.remaining || "-" },
      { header: "TITLE", value: (row) => row.title },
    ]),
    "",
    renderListedCount(exams.length, "exam"),
  ].join("\n");
