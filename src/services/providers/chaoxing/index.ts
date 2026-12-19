import { Context, Data, Effect, Layer, Optic, Ref, Schema } from "effect";
import { Cookies, HttpClient, type HttpClientError, HttpClientRequest } from "effect/http";

import { AppConfig, type AppConfigError, type AppConfigState } from "../../config/index.js";
import { encryptChaoxing } from "./crypto.js";
import {
  ChaoxingActivityListResponse,
  ChaoxingAiEvaluateResponse,
  ChaoxingAnanasStatus,
  ChaoxingBackClazzResponse,
  ChaoxingLoginResponse,
  ChaoxingNoticeListResponse,
  ChaoxingUserInfoResponse,
  ChaoxingWorkTestPendingResponse,
} from "./interfaces/index.js";
import {
  type ChaoxingChapterItem,
  type ChaoxingChapterTask,
  type ChaoxingCourseTokens,
  type ChaoxingExamItem,
  type ChaoxingMaterialItem,
  type ChaoxingWorkItem,
  type ChaoxingWorkTask,
  parseChaoxingChapterCards,
  parseChaoxingChapters,
  parseChaoxingCourseTokens,
  parseChaoxingExamList,
  parseChaoxingMaterials,
  parseChaoxingWorkList,
  parseChaoxingWorkTask,
} from "./parsers.js";

export const DefaultChaoxingUrl = "https://passport2.chaoxing.com" as const;

const DefaultUserAgent = "Mozilla/5.0 (compatible; openedu/0.1.0)" as const;
const ChaoxingSsoUrl = "https://sso.chaoxing.com/apis/login/userLogin4Uname.do" as const;
const ChaoxingCoursesUrl = "https://mooc1-api.chaoxing.com/mycourse/backclazzdata?view=json&rss=1" as const;
const ChaoxingPendingUrl = "https://mooc1-2.chaoxing.com/mooc-ans/api/workTestPendingNew" as const;
const ChaoxingMiddleUrl = "https://mooc1.chaoxing.com/visit/stucoursemiddle" as const;
const ChaoxingWorkListUrl = "https://mooc1.chaoxing.com/mooc2/work/list" as const;
const ChaoxingExamListUrl = "https://mooc1.chaoxing.com/exam-ans/mooc2/exam/exam-list" as const;
const ChaoxingMaterialsUrl = "https://mooc2-ans.chaoxing.com/mooc2-ans/coursedata/stu-datalist" as const;
const ChaoxingActiveListUrl = "https://mobilelearn.chaoxing.com/v2/apis/active/student/activelist" as const;
const ChaoxingNoticesUrl = "https://notice.chaoxing.com/pc/notice/getNoticeList" as const;
const ChaoxingAnanasStatusUrl = "https://mooc1.chaoxing.com/ananas/status" as const;
const ChaoxingChaptersUrl = "https://mooc2-ans.chaoxing.com/mooc2-ans/mycourse/studentcourse" as const;
const ChaoxingChapterCardsUrl = "https://mooc1.chaoxing.com/mooc-ans/knowledge/cards" as const;
const ChaoxingAiEvalLoadUrl = "https://mooc2-ans.chaoxing.com/mooc2-ans/ai-evaluate/v2/answer/load-data" as const;

const $account = Optic.id<AppConfigState>().key("account");

export interface ChaoxingApiConfig {
  readonly url?: string | URL | undefined;
  readonly account: string;
  readonly config: AppConfigState;
}

export class ChaoxingResponseError extends Data.TaggedError("ChaoxingResponseError")<{
  readonly url: string;
  readonly status: number;
  readonly message: string;
}> {}

export class ChaoxingParseError extends Data.TaggedError("ChaoxingParseError")<{
  readonly url: string;
  readonly status: number;
  readonly body: string;
  readonly cause: unknown;
}> {}

export type ChaoxingApiError =
  | AppConfigError
  | HttpClientError.HttpClientError
  | Schema.SchemaError
  | ChaoxingResponseError
  | ChaoxingParseError;

export interface ChaoxingCourseRef {
  readonly courseId: string;
  readonly clazzId: string;
  readonly cpi: string;
}

export type ChaoxingApiShape = {
  readonly login: (input: {
    readonly username: string;
    readonly password: string;
  }) => Effect.Effect<
    { readonly response: ChaoxingLoginResponse; readonly cookies: Cookies.Cookies },
    ChaoxingApiError
  >;
  readonly getUserInfo: Effect.Effect<ChaoxingUserInfoResponse, ChaoxingApiError>;
  readonly listCourses: Effect.Effect<ChaoxingBackClazzResponse, ChaoxingApiError>;
  readonly getPending: (
    classIds: ReadonlyArray<string>,
  ) => Effect.Effect<ChaoxingWorkTestPendingResponse, ChaoxingApiError>;
  readonly resolveCourseTokens: (course: ChaoxingCourseRef) => Effect.Effect<ChaoxingCourseTokens, ChaoxingApiError>;
  readonly listWorks: (
    tokens: ChaoxingCourseTokens,
  ) => Effect.Effect<ReadonlyArray<ChaoxingWorkItem>, ChaoxingApiError>;
  readonly getWorkTask: (url: string) => Effect.Effect<ChaoxingWorkTask, ChaoxingApiError>;
  readonly listExams: (
    tokens: ChaoxingCourseTokens,
  ) => Effect.Effect<ReadonlyArray<ChaoxingExamItem>, ChaoxingApiError>;
  readonly listMaterials: (
    tokens: ChaoxingCourseTokens,
  ) => Effect.Effect<ReadonlyArray<ChaoxingMaterialItem>, ChaoxingApiError>;
  readonly listActivities: (input: {
    readonly fid: string;
    readonly courseId: string;
    readonly clazzId: string;
  }) => Effect.Effect<ChaoxingActivityListResponse, ChaoxingApiError>;
  readonly getAiEvaluateTask: (input: {
    readonly courseId: string;
    readonly clazzId: string;
    readonly cpi: string;
    readonly stuUrl: string;
  }) => Effect.Effect<ChaoxingAiEvaluateResponse, ChaoxingApiError>;
  readonly listNotices: (input?: {
    readonly page?: number | undefined;
    readonly size?: number | undefined;
    readonly type?: number | undefined;
  }) => Effect.Effect<ChaoxingNoticeListResponse, ChaoxingApiError>;
  readonly getMaterialStatus: (objectId: string) => Effect.Effect<ChaoxingAnanasStatus, ChaoxingApiError>;
  readonly downloadBinary: (url: string) => Effect.Effect<Uint8Array, ChaoxingApiError>;
  readonly listChapters: (
    course: ChaoxingCourseRef,
  ) => Effect.Effect<ReadonlyArray<ChaoxingChapterItem>, ChaoxingApiError>;
  readonly listChapterTasks: (input: {
    readonly course: ChaoxingCourseRef;
    readonly knowledgeId: string;
  }) => Effect.Effect<ReadonlyArray<ChaoxingChapterTask>, ChaoxingApiError>;
};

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

const buildCookieHeader = (stored: ReadonlyArray<Cookies.Cookie>): string => {
  const map = new Map<string, string>();

  for (const cookie of stored) {
    if (cookie.name.length > 0 && cookie.valueEncoded.length > 0) {
      map.set(cookie.name, cookie.valueEncoded);
    }
  }

  return Array.from(map.entries())
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
};

const decodeJsonText = <S extends Schema.Top & { readonly DecodingServices: never }>(
  schema: S,
  url: string,
  status: number,
  body: string,
): Effect.Effect<S["Type"], ChaoxingParseError> =>
  Effect.try({
    try: (): unknown => JSON.parse(body),
    catch: (cause) =>
      new ChaoxingParseError({
        url,
        status,
        body: body.slice(0, 1000),
        cause,
      }),
  }).pipe(
    Effect.flatMap((parsed) =>
      Schema.decodeUnknownEffect(schema)(parsed).pipe(
        Effect.mapError(
          (cause) =>
            new ChaoxingParseError({
              url,
              status,
              body: body.slice(0, 1000),
              cause,
            }),
        ),
      ),
    ),
  );

export class ChaoxingApi extends Context.Service<ChaoxingApi, ChaoxingApiShape>()(
  "openedu/services/providers/chaoxing/ChaoxingApi",
  {
    make: ({ url: baseUrl, account, config }: ChaoxingApiConfig) =>
      Effect.gen(function* () {
        const appConfig = yield* AppConfig;
        const baseHttpClient = yield* HttpClient.HttpClient;
        const cookiesRef = yield* Ref.make<ReadonlyArray<Cookies.Cookie>>(
          config.account[account]?.cookies.cookies ?? [],
        );
        const loginOrigin = (baseUrl === undefined ? DefaultChaoxingUrl : String(baseUrl)).replace(/\/+$/, "");

        const recordCookies = (responseCookies: Cookies.Cookies) =>
          Cookies.isEmpty(responseCookies)
            ? Effect.void
            : Ref.updateAndGet(
                cookiesRef,
                (existing) => Cookies.merge(Cookies.fromIterable(existing), responseCookies).cookies,
              ).pipe(
                Effect.flatMap((updated) =>
                  appConfig.update((state) => replaceAccountCookies(state, account, Cookies.fromIterable(updated))),
                ),
              );

        const send = Effect.fn("services.chaoxing-api.send")(function* (
          request: HttpClientRequest.HttpClientRequest,
          options?: { readonly persistCookies?: boolean },
        ) {
          const stored = yield* Ref.get(cookiesRef);
          const cookieHeader = buildCookieHeader(stored);
          let prepared = HttpClientRequest.setHeaders(request, {
            "user-agent": DefaultUserAgent,
            referer: "https://mooc2-ans.chaoxing.com/",
          });

          if (cookieHeader.length > 0) {
            prepared = HttpClientRequest.setHeader(prepared, "cookie", cookieHeader);
          }

          const response = yield* baseHttpClient.execute(prepared);

          if (options?.persistCookies !== false) {
            yield* recordCookies(response.cookies);
          }

          return response;
        });

        const fetchJson = <S extends Schema.Top & { readonly DecodingServices: never }>(
          request: HttpClientRequest.HttpClientRequest,
          schema: S,
        ): Effect.Effect<S["Type"], ChaoxingApiError> =>
          Effect.gen(function* () {
            const response = yield* send(request);
            const body = yield* response.text;

            if (response.status < 200 || response.status >= 300) {
              return yield* new ChaoxingResponseError({
                url: request.url,
                status: response.status,
                message: `Chaoxing request failed with status ${response.status}`,
              });
            }

            return yield* decodeJsonText(schema, request.url, response.status, body);
          });

        const fetchText = (request: HttpClientRequest.HttpClientRequest): Effect.Effect<string, ChaoxingApiError> =>
          Effect.gen(function* () {
            let current = request;

            for (let hops = 0; hops < 5; hops++) {
              const response = yield* send(current);
              const location = response.headers["location"];

              if (response.status >= 300 && response.status < 400 && location !== undefined && location.length > 0) {
                const nextUrl = location.startsWith("http") ? location : new URL(location, current.url).href;
                current = HttpClientRequest.get(nextUrl);
                continue;
              }

              const body = yield* response.text;

              if (response.status < 200 || response.status >= 300) {
                return yield* new ChaoxingResponseError({
                  url: current.url,
                  status: response.status,
                  message: `Chaoxing request failed with status ${response.status}`,
                });
              }

              return body;
            }

            return yield* new ChaoxingResponseError({
              url: current.url,
              status: 302,
              message: "Chaoxing request exceeded maximum redirect hops.",
            });
          });

        const login: ChaoxingApiShape["login"] = Effect.fn("services.chaoxing-api.login")(function* (input) {
          const form = new URLSearchParams({
            fid: "-1",
            uname: encryptChaoxing(input.username),
            password: encryptChaoxing(input.password),
            refer: "http%3A%2F%2Fi.mooc.chaoxing.com",
            t: "true",
            forbidotherlogin: "0",
            validate: "",
            doubleFactorLogin: "0",
            independentId: "0",
            independentNameId: "0",
          });
          const loginUrl = `${loginOrigin}/fanyalogin`;
          const request = HttpClientRequest.post(loginUrl).pipe(
            HttpClientRequest.setHeaders({
              "content-type": "application/x-www-form-urlencoded; charset=UTF-8",
              "x-requested-with": "XMLHttpRequest",
              origin: loginOrigin,
              referer: `${loginOrigin}/login?fid=&newversion=true`,
            }),
            HttpClientRequest.bodyText(form.toString(), "application/x-www-form-urlencoded; charset=UTF-8"),
          );

          const response = yield* send(request, { persistCookies: false });
          const body = yield* response.text;

          if (response.status < 200 || response.status >= 300) {
            return yield* new ChaoxingResponseError({
              url: loginUrl,
              status: response.status,
              message: `Chaoxing login failed with status ${response.status}`,
            });
          }

          const decoded = yield* decodeJsonText(ChaoxingLoginResponse, loginUrl, response.status, body);

          return {
            response: decoded,
            cookies: response.cookies,
          };
        });

        const getUserInfo: ChaoxingApiShape["getUserInfo"] = fetchJson(
          HttpClientRequest.get(ChaoxingSsoUrl),
          ChaoxingUserInfoResponse,
        ).pipe(Effect.withSpan("services.chaoxing-api.getUserInfo"));

        const listCourses: ChaoxingApiShape["listCourses"] = fetchJson(
          HttpClientRequest.get(ChaoxingCoursesUrl),
          ChaoxingBackClazzResponse,
        ).pipe(Effect.withSpan("services.chaoxing-api.listCourses"));

        const getPending: ChaoxingApiShape["getPending"] = Effect.fn("services.chaoxing-api.getPending")(
          function* (classIds) {
            if (classIds.length === 0) {
              return [];
            }

            const form = new URLSearchParams({ classIds: classIds.join(",") });
            const request = HttpClientRequest.post(ChaoxingPendingUrl).pipe(
              HttpClientRequest.bodyText(form.toString(), "application/x-www-form-urlencoded; charset=UTF-8"),
            );

            return yield* fetchJson(request, ChaoxingWorkTestPendingResponse);
          },
        );

        const resolveCourseTokens: ChaoxingApiShape["resolveCourseTokens"] = Effect.fn(
          "services.chaoxing-api.resolveCourseTokens",
        )(function* (course) {
          const midUrl = `${ChaoxingMiddleUrl}?courseid=${encodeURIComponent(course.courseId)}&clazzid=${encodeURIComponent(course.clazzId)}&cpi=${encodeURIComponent(course.cpi)}&ismooc2=1&v=2`;
          const midResponse = yield* send(HttpClientRequest.get(midUrl));
          const location = midResponse.headers["location"];

          if (location === undefined || location.length === 0) {
            const finalBody = yield* midResponse.text;
            const resolvedUrl = midResponse.request.url;

            if (midResponse.status < 200 || midResponse.status >= 300) {
              return yield* new ChaoxingResponseError({
                url: midUrl,
                status: midResponse.status,
                message: `Failed to resolve Chaoxing course entry (status ${midResponse.status})`,
              });
            }

            return parseChaoxingCourseTokens(finalBody, resolvedUrl, course);
          }

          const targetUrl = location.startsWith("http") ? location : new URL(location, midUrl).href;
          const stuHtml = yield* fetchText(HttpClientRequest.get(targetUrl));

          return parseChaoxingCourseTokens(stuHtml, targetUrl, course);
        });

        const listWorks: ChaoxingApiShape["listWorks"] = Effect.fn("services.chaoxing-api.listWorks")(
          function* (tokens) {
            const params = new URLSearchParams({
              courseId: tokens.courseId,
              classId: tokens.clazzId,
              cpi: tokens.cpi,
              ut: "s",
              t: tokens.t,
              stuenc: tokens.stuenc,
              enc: tokens.workEnc,
            });
            const html = yield* fetchText(HttpClientRequest.get(`${ChaoxingWorkListUrl}?${params.toString()}`));

            return parseChaoxingWorkList(html);
          },
        );

        const getWorkTask: ChaoxingApiShape["getWorkTask"] = Effect.fn("services.chaoxing-api.getWorkTask")(
          function* (url) {
            const html = yield* fetchText(HttpClientRequest.get(url));

            return parseChaoxingWorkTask(html);
          },
        );

        const listExams: ChaoxingApiShape["listExams"] = Effect.fn("services.chaoxing-api.listExams")(
          function* (tokens) {
            const params = new URLSearchParams({
              courseid: tokens.courseId,
              clazzid: tokens.clazzId,
              cpi: tokens.cpi,
              ut: "s",
              t: tokens.t,
              userId: tokens.userId,
              enc2: tokens.enc2,
              stuenc: tokens.stuenc,
              enc: tokens.examEnc,
              openc: tokens.openc,
            });
            const html = yield* fetchText(HttpClientRequest.get(`${ChaoxingExamListUrl}?${params.toString()}`));

            return parseChaoxingExamList(html);
          },
        );

        const listMaterials: ChaoxingApiShape["listMaterials"] = Effect.fn("services.chaoxing-api.listMaterials")(
          function* (tokens) {
            const params = new URLSearchParams({
              courseid: tokens.courseId,
              clazzid: tokens.clazzId,
              cpi: tokens.cpi,
              ut: "s",
              t: tokens.t,
              userId: tokens.userId,
              enc2: tokens.enc2,
              stuenc: tokens.stuenc,
            });
            const html = yield* fetchText(HttpClientRequest.get(`${ChaoxingMaterialsUrl}?${params.toString()}`));

            return parseChaoxingMaterials(html);
          },
        );

        const listActivities: ChaoxingApiShape["listActivities"] = Effect.fn("services.chaoxing-api.listActivities")(
          function* (input) {
            const params = new URLSearchParams({
              fid: input.fid,
              courseId: input.courseId,
              classId: input.clazzId,
              showNotStartedActive: "0",
            });

            return yield* fetchJson(
              HttpClientRequest.get(`${ChaoxingActiveListUrl}?${params.toString()}`),
              ChaoxingActivityListResponse,
            );
          },
        );

        const getAiEvaluateTask: ChaoxingApiShape["getAiEvaluateTask"] = Effect.fn(
          "services.chaoxing-api.getAiEvaluateTask",
        )(function* (input) {
          const redir = yield* send(HttpClientRequest.get(input.stuUrl));
          const location = redir.headers["location"] ?? input.stuUrl;
          const target = new URL(location, "https://mooc2-ans.chaoxing.com");
          const publishRelationUuid = target.searchParams.get("publishRelationUuid") ?? "";

          if (publishRelationUuid.length === 0) {
            return yield* new ChaoxingResponseError({
              url: input.stuUrl,
              status: redir.status,
              message: "Could not resolve publishRelationUuid for AI evaluation task.",
            });
          }

          const params = new URLSearchParams({
            courseid: input.courseId,
            clazzid: input.clazzId,
            cpi: input.cpi,
            publishRelationUuid,
          });

          return yield* fetchJson(
            HttpClientRequest.get(`${ChaoxingAiEvalLoadUrl}?${params.toString()}`),
            ChaoxingAiEvaluateResponse,
          );
        });

        const listNotices: ChaoxingApiShape["listNotices"] = Effect.fn("services.chaoxing-api.listNotices")(
          function* (input) {
            const form = new URLSearchParams({
              type: String(input?.type ?? 2),
              page: String(input?.page ?? 1),
              size: String(input?.size ?? 20),
            });
            const request = HttpClientRequest.post(ChaoxingNoticesUrl).pipe(
              HttpClientRequest.bodyText(form.toString(), "application/x-www-form-urlencoded; charset=UTF-8"),
            );

            return yield* fetchJson(request, ChaoxingNoticeListResponse);
          },
        );

        const getMaterialStatus: ChaoxingApiShape["getMaterialStatus"] = Effect.fn(
          "services.chaoxing-api.getMaterialStatus",
        )(function* (objectId) {
          return yield* fetchJson(
            HttpClientRequest.get(`${ChaoxingAnanasStatusUrl}/${encodeURIComponent(objectId)}`),
            ChaoxingAnanasStatus,
          );
        });

        const downloadBinary: ChaoxingApiShape["downloadBinary"] = Effect.fn("services.chaoxing-api.downloadBinary")(
          function* (url) {
            let current = HttpClientRequest.get(url);

            for (let hops = 0; hops < 5; hops++) {
              const response = yield* send(current);
              const location = response.headers["location"];

              if (response.status >= 300 && response.status < 400 && location !== undefined && location.length > 0) {
                const nextUrl = location.startsWith("http") ? location : new URL(location, current.url).href;
                current = HttpClientRequest.get(nextUrl);
                continue;
              }

              if (response.status < 200 || response.status >= 300) {
                return yield* new ChaoxingResponseError({
                  url: current.url,
                  status: response.status,
                  message: `Chaoxing download failed with status ${response.status}`,
                });
              }

              const buffer = yield* response.arrayBuffer;
              return new Uint8Array(buffer);
            }

            return yield* new ChaoxingResponseError({
              url: current.url,
              status: 302,
              message: "Chaoxing download exceeded maximum redirect hops.",
            });
          },
        );

        const listChapters: ChaoxingApiShape["listChapters"] = Effect.fn("services.chaoxing-api.listChapters")(
          function* (course) {
            const params = new URLSearchParams({
              courseid: course.courseId,
              clazzid: course.clazzId,
              cpi: course.cpi,
              ut: "s",
            });
            const html = yield* fetchText(HttpClientRequest.get(`${ChaoxingChaptersUrl}?${params.toString()}`));

            return parseChaoxingChapters(html);
          },
        );

        const listChapterTasks: ChaoxingApiShape["listChapterTasks"] = Effect.fn(
          "services.chaoxing-api.listChapterTasks",
        )(function* (input) {
          const params = new URLSearchParams({
            clazzid: input.course.clazzId,
            courseid: input.course.courseId,
            knowledgeid: input.knowledgeId,
            num: "0",
            ut: "s",
            cpi: input.course.cpi,
            v: "20160407-3",
          });
          const html = yield* fetchText(HttpClientRequest.get(`${ChaoxingChapterCardsUrl}?${params.toString()}`));

          return parseChaoxingChapterCards(html);
        });

        return {
          login,
          getUserInfo,
          listCourses,
          getPending,
          resolveCourseTokens,
          listWorks,
          getWorkTask,
          listExams,
          listMaterials,
          listActivities,
          getAiEvaluateTask,
          listNotices,
          getMaterialStatus,
          downloadBinary,
          listChapters,
          listChapterTasks,
        };
      }),
  },
) {
  public static readonly layer = (config: ChaoxingApiConfig) => Layer.effect(ChaoxingApi, ChaoxingApi.make(config));
}
