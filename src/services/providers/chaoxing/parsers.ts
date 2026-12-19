export interface ChaoxingCourseTokens {
  readonly courseId: string;
  readonly clazzId: string;
  readonly cpi: string;
  readonly stuenc: string;
  readonly t: string;
  readonly workEnc: string;
  readonly examEnc: string;
  readonly openc: string;
  readonly enc: string;
  readonly enc2: string;
  readonly userId: string;
  readonly fid: string;
}

export interface ChaoxingWorkItem {
  readonly title: string;
  readonly status: string;
  readonly remaining: string;
  readonly url: string;
  readonly workId: string | null;
  readonly answerId: string | null;
}

export interface ChaoxingWorkQuestion {
  readonly id: string;
  readonly type: string;
  readonly prompt: string;
}

export interface ChaoxingWorkTask {
  readonly title: string;
  readonly status: string;
  readonly timeRange: string;
  readonly questionCount: string;
  readonly maxScore: string;
  readonly questions: ReadonlyArray<ChaoxingWorkQuestion>;
}

export interface ChaoxingExamItem {
  readonly title: string;
  readonly status: string;
  readonly remaining: string;
  readonly examId: string | null;
  readonly action: string;
}

export interface ChaoxingMaterialItem {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  readonly objectId: string;
  readonly size: string;
  readonly creator: string;
  readonly updatedAt: string;
  readonly downloadUrl: string | null;
}

export interface ChaoxingChapterItem {
  readonly knowledgeId: string;
  readonly title: string;
  readonly unfinishedJobs: number;
}

export interface ChaoxingChapterTask {
  readonly type: string;
  readonly name: string;
  readonly job: boolean;
  readonly passed: boolean;
  readonly objectId: string | null;
}

const decodeHtmlEntities = (input: string): string =>
  input
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&nbsp;", " ")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)));

const stripHtml = (input: string): string =>
  decodeHtmlEntities(
    input
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n")
      .replace(/<[^>]+>/g, ""),
  )
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 0)
    .join("\n");

const readHiddenInput = (html: string, id: string): string => {
  const pattern = new RegExp(`id="${id}"[^>]*value="([^"]*)"`);
  return html.match(pattern)?.[1] ?? "";
};

const readUrlParam = (rawUrl: string, key: string): string | null => {
  try {
    return new URL(rawUrl).searchParams.get(key);
  } catch {
    return null;
  }
};

export const parseChaoxingCourseTokens = (
  html: string,
  redirectUrl: string,
  fallback: { readonly courseId: string; readonly clazzId: string; readonly cpi: string },
): ChaoxingCourseTokens => {
  const parsed = new URL(redirectUrl);

  return {
    courseId: readHiddenInput(html, "courseid") || fallback.courseId,
    clazzId: readHiddenInput(html, "clazzid") || fallback.clazzId,
    cpi: readHiddenInput(html, "cpi") || fallback.cpi,
    stuenc: parsed.searchParams.get("enc") ?? "",
    t: parsed.searchParams.get("t") ?? String(Date.now()),
    workEnc: readHiddenInput(html, "workEnc"),
    examEnc: readHiddenInput(html, "examEnc"),
    openc: readHiddenInput(html, "openc"),
    enc: readHiddenInput(html, "enc"),
    enc2: readHiddenInput(html, "enc2"),
    userId: readHiddenInput(html, "userId"),
    fid: readHiddenInput(html, "fid"),
  };
};

export const parseChaoxingWorkList = (html: string): ReadonlyArray<ChaoxingWorkItem> => {
  const listMatch = html.match(/<div class="bottomList"[\s\S]*?<ul>([\s\S]*?)<\/ul>/i);
  if (listMatch === null) {
    return [];
  }

  const listBody = listMatch[1] ?? "";
  const items: Array<ChaoxingWorkItem> = [];
  const itemPattern = /<li\b([^>]*)>([\s\S]*?)<\/li>/gi;

  for (const match of listBody.matchAll(itemPattern)) {
    const attrs = match[1] ?? "";
    const body = match[2] ?? "";
    const url = decodeHtmlEntities(attrs.match(/\bdata="([^"]*)"/i)?.[1] ?? "");
    const title = stripHtml(body.match(/<p class="overHidden2[^"]*">([\s\S]*?)<\/p>/i)?.[1] ?? "");
    const status = stripHtml(body.match(/<p class="status[^"]*">([\s\S]*?)<\/p>/i)?.[1] ?? "");
    const remaining = stripHtml(body.match(/<div class="time[^"]*"[^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "");

    if (title.length === 0) {
      continue;
    }

    items.push({
      title,
      status,
      remaining,
      url,
      workId: readUrlParam(url, "workId") ?? readUrlParam(url, "activeId"),
      answerId: readUrlParam(url, "answerId"),
    });
  }

  return items;
};

export const parseChaoxingWorkTask = (html: string): ChaoxingWorkTask => {
  const title = stripHtml(html.match(/<h2 class="mark_title"[^>]*>([\s\S]*?)<\/h2>/i)?.[1] ?? "");
  const infoHead = html.match(/<div class="infoHead"[^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "";
  const questionCount = stripHtml(infoHead.match(/题量:\s*([^<]+)/)?.[1] ?? "");
  const maxScore = stripHtml(infoHead.match(/满分:\s*([^<]+)/)?.[1] ?? "");
  const timeRange = stripHtml(infoHead.match(/<p>作答时间:([\s\S]*?)<\/p>/i)?.[1] ?? "");
  const status = stripHtml(infoHead.match(/<span class="work-[^"]*-label"[^>]*>([\s\S]*?)<\/span>/i)?.[1] ?? "");

  const questions: Array<ChaoxingWorkQuestion> = [];
  const questionPattern =
    /<div class="[^"]*singleQuesId"([^>]*)>([\s\S]*?)(?=<div class="[^"]*singleQuesId"|<\/form>)/gi;

  for (const match of html.matchAll(questionPattern)) {
    const attrs = match[1] ?? "";
    const body = match[2] ?? "";
    const id = attrs.match(/\bdata="([^"]*)"/i)?.[1] ?? "";
    const type = decodeHtmlEntities(attrs.match(/\btypeName="([^"]*)"/i)?.[1] ?? "");
    const rawPrompt =
      body.match(/<h3[^>]*class="mark_name[^"]*"[^>]*>([\s\S]*?)<\/h3>/i)?.[1] ??
      body.match(/<div class="stem_answer"[^>]*>([\s\S]*?)<\/div>/i)?.[1] ??
      "";
    const prompt = stripHtml(rawPrompt.replace(/<div class="editor-iframe"[\s\S]*$/i, ""));

    questions.push({ id, type, prompt });
  }

  return {
    title,
    status,
    timeRange,
    questionCount,
    maxScore,
    questions,
  };
};

export const parseChaoxingExamList = (html: string): ReadonlyArray<ChaoxingExamItem> => {
  const listMatch = html.match(/<div class="bottomList"[^>]*>[\s\S]*?<ul>([\s\S]*?)<\/ul>/i);
  if (listMatch === null) {
    return [];
  }

  const listBody = listMatch[1] ?? "";
  const items: Array<ChaoxingExamItem> = [];
  const itemPattern = /<li\b[^>]*>([\s\S]*?)<\/li>/gi;

  for (const match of listBody.matchAll(itemPattern)) {
    const body = match[1] ?? "";
    const title = stripHtml(body.match(/<p class="overHidden2[^"]*">([\s\S]*?)<\/p>/i)?.[1] ?? "");
    const status = stripHtml(body.match(/<p class="status[^"]*">([\s\S]*?)<\/p>/i)?.[1] ?? "");
    const remaining = stripHtml(body.match(/<div class="time[^"]*"[^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "");
    const onclick = decodeHtmlEntities(body.match(/\bonclick="([^"]*)"/i)?.[1] ?? "");
    const examId = onclick.match(/'(\d+)'/)?.[1] ?? null;

    if (title.length === 0) {
      continue;
    }

    items.push({
      title,
      status,
      remaining,
      examId,
      action: onclick,
    });
  }

  return items;
};

export const parseChaoxingMaterials = (html: string): ReadonlyArray<ChaoxingMaterialItem> => {
  const items: Array<ChaoxingMaterialItem> = [];

  for (const match of html.matchAll(
    /<ul\b([^>]*class="dataBody_td"[^>]*)>([\s\S]*?)(?=<ul\b[^>]*class="dataBody_td"|<\/div>\s*<\/div>)/gi,
  )) {
    const attrs = match[1] ?? "";
    const body = match[2] ?? "";
    const id = attrs.match(/\bid="([^"]*)"/i)?.[1] ?? "";
    const name = decodeHtmlEntities(attrs.match(/\bdataName="([^"]*)"/i)?.[1] ?? "");
    const type = decodeHtmlEntities(attrs.match(/\btype="([^"]*)"/i)?.[1] ?? "");
    const objectId = attrs.match(/\bobjectId="([^"]*)"/i)?.[1] ?? "";
    const size = stripHtml(body.match(/<li class="dataBody_size_stu"[^>]*>([\s\S]*?)<\/li>/i)?.[1] ?? "");
    const creator = stripHtml(body.match(/<li class="dataBody_creater_stu"[^>]*>([\s\S]*?)<\/li>/i)?.[1] ?? "");
    const updatedAt = stripHtml(body.match(/<li class="dataBody_time_stu"[^>]*>([\s\S]*?)<\/li>/i)?.[1] ?? "");
    const downloadUrlRaw = body.match(
      /href=['"](https:\/\/mooc1\.chaoxing\.com\/coursedata\/downloadData\?[^'"]+)['"]/i,
    )?.[1];
    const downloadUrl = downloadUrlRaw === undefined ? null : decodeHtmlEntities(downloadUrlRaw);

    if (id.length === 0 && name.length === 0) {
      continue;
    }

    items.push({
      id,
      name,
      type,
      objectId,
      size,
      creator,
      updatedAt,
      downloadUrl,
    });
  }

  return items;
};

export const parseChaoxingChapters = (html: string): ReadonlyArray<ChaoxingChapterItem> => {
  const items: Array<ChaoxingChapterItem> = [];
  const seen = new Set<string>();
  const pattern = /id="cur(\d+)"[^>]*title="([^"]*)"([\s\S]*?)(?=id="cur\d+"|<\/div>\s*<\/div>\s*<\/div>)/gi;

  for (const match of html.matchAll(pattern)) {
    const knowledgeId = match[1] ?? "";
    const title = decodeHtmlEntities(match[2] ?? "").trim();
    const tail = match[3] ?? "";

    if (knowledgeId.length === 0 || seen.has(knowledgeId)) {
      continue;
    }

    seen.add(knowledgeId);
    const unfinishedMatch = tail.match(/catalog_points_yi[^>]*>(\d+)<\/span>/i);
    const unfinishedJobs = unfinishedMatch === null ? 0 : Number(unfinishedMatch[1] ?? 0);

    items.push({ knowledgeId, title, unfinishedJobs });
  }

  return items;
};

export const parseChaoxingChapterCards = (html: string): ReadonlyArray<ChaoxingChapterTask> => {
  const match = html.match(/mArg\s*=\s*(\{[\s\S]*?\});/);
  if (match === null) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(match[1] ?? "{}");
    if (typeof parsed !== "object" || parsed === null || !("attachments" in parsed)) {
      return [];
    }

    const attachments = (parsed as { readonly attachments?: unknown }).attachments;
    if (!Array.isArray(attachments)) {
      return [];
    }

    const tasks: Array<ChaoxingChapterTask> = [];
    for (const raw of attachments) {
      if (typeof raw !== "object" || raw === null) {
        continue;
      }

      const item = raw as {
        readonly type?: unknown;
        readonly job?: unknown;
        readonly isPassed?: unknown;
        readonly objectId?: unknown;
        readonly property?: { readonly name?: unknown; readonly objectid?: unknown } | undefined;
      };
      const name = typeof item.property?.name === "string" ? item.property.name : "";
      const type = typeof item.type === "string" ? item.type : "unknown";
      const objectId =
        typeof item.objectId === "string"
          ? item.objectId
          : typeof item.property?.objectid === "string"
            ? item.property.objectid
            : null;

      tasks.push({
        type,
        name,
        job: item.job === true,
        passed: item.isPassed === true,
        objectId,
      });
    }

    return tasks;
  } catch {
    return [];
  }
};
