import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/unstable/httpapi";

const StringValue = Schema.String;

const MyproblemIdentifierParams = {
  identifier: StringValue,
};

/*
Sample: GET /api/problems/4vwot8ys/start.json?zzud=<login>
{
  "status": 0,
  "message": "success",
  "identifier": "<myproblem workspace identifier>"
}
*/
const MyproblemStartResponse = Schema.Struct({
  status: Schema.Int,
  message: StringValue,
  identifier: StringValue,
});

/*
Sample: GET /api/myproblems/<workspace>.json?exercise_id=249118&zzud=<login>
{
  "is_file": false,
  "id": 1671185,
  "name": "<problem name>",
  "difficult": 2,
  "time_limit": 10,
  "description": "<markdown statement>",
  "score": 1,
  "identifier": "4vwot8ys",
  "status": 1,
  "all_language": ["Python"],
  "language": "Python",
  "username": "<author>",
  "code": "<base64 starter or saved code>",
  "decode_code": "<base64 code>",
  "pass_count": 0,
  "submit_count": 0,
  "passed": false,
  "test_case_size": 4
}
*/
const HackDetail = Schema.Struct({
  is_file: Schema.optionalKey(Schema.NullishOr(Schema.Boolean)),
  id: Schema.Int,
  name: StringValue,
  difficult: Schema.optionalKey(Schema.NullishOr(Schema.Int)),
  time_limit: Schema.optionalKey(Schema.NullishOr(Schema.Number)),
  description: Schema.optionalKey(Schema.NullishOr(Schema.String)),
  score: Schema.optionalKey(Schema.NullishOr(Schema.Number)),
  identifier: StringValue,
  status: Schema.optionalKey(Schema.NullishOr(Schema.Int)),
  all_language: Schema.optionalKey(Schema.NullishOr(Schema.Array(Schema.String))),
  language: Schema.optionalKey(Schema.NullishOr(Schema.String)),
  username: Schema.optionalKey(Schema.NullishOr(Schema.String)),
  code: Schema.optionalKey(Schema.NullishOr(Schema.String)),
  decode_code: Schema.optionalKey(Schema.NullishOr(Schema.String)),
  pass_count: Schema.optionalKey(Schema.NullishOr(Schema.Int)),
  submit_count: Schema.optionalKey(Schema.NullishOr(Schema.Int)),
  passed: Schema.optionalKey(Schema.NullishOr(Schema.Boolean)),
  test_case_size: Schema.optionalKey(Schema.NullishOr(Schema.Int)),
});

/*
Sample: GET /api/myproblems/<workspace>.json?exercise_id=249118&zzud=<login>
{
  "input": "1996",
  "is_file": false
}
*/
const HackTestCase = Schema.Struct({
  input: Schema.optionalKey(Schema.NullishOr(Schema.String)),
  is_file: Schema.optionalKey(Schema.NullishOr(Schema.Boolean)),
});

/*
Sample: GET /api/myproblems/<workspace>.json?exercise_id=249118&zzud=<login>
{
  "attachments_count": 0,
  "hack": "<HackDetail>",
  "test_case": "<HackTestCase>"
}

Error sample:
{
  "status": 403,
  "message": "<error message>"
}
*/
const MyproblemDetailResponse = Schema.Struct({
  status: Schema.optionalKey(Schema.NullishOr(Schema.Int)),
  message: Schema.optionalKey(Schema.NullishOr(Schema.String)),
  attachments_count: Schema.optionalKey(Schema.NullishOr(Schema.Int)),
  hack: Schema.optionalKey(Schema.NullishOr(HackDetail)),
  test_case: Schema.optionalKey(Schema.NullishOr(HackTestCase)),
});

/*
Sample: POST /api/myproblems/<workspace>/update_code.json?zzud=<login>
{
  "code": "<base64 source code>",
  "language": "Python",
  "exercise_id": "249118",
  "question_id": "16627414"
}
*/
const MyproblemUpdateCodePayload = Schema.Struct({
  code: StringValue,
  language: StringValue,
  exercise_id: StringValue,
  question_id: StringValue,
}).pipe(HttpApiSchema.asJson({ contentType: "application/json; charset=utf-8" }));

/*
Sample: POST /api/myproblems/<workspace>/code_submit.json?zzud=<login>
{
  "exercise_id": "249118",
  "question_id": "16627414"
}
*/
const ExamExtras = Schema.Struct({
  exercise_id: StringValue,
  question_id: StringValue,
});

/*
Sample: POST /api/myproblems/<workspace>/code_debug.json?zzud=<login>
{
  "input": "2000",
  "extras": "<ExamExtras>"
}
*/
const MyproblemCodeDebugPayload = Schema.Struct({
  input: Schema.optionalKey(Schema.NullishOr(Schema.String)),
  extras: ExamExtras,
}).pipe(HttpApiSchema.asJson({ contentType: "application/json; charset=utf-8" }));

/*
Sample: POST /api/myproblems/<workspace>/code_submit.json?zzud=<login>
{
  "extras": "<ExamExtras>"
}
*/
const MyproblemCodeSubmitPayload = Schema.Struct({
  extras: ExamExtras,
}).pipe(HttpApiSchema.asJson({ contentType: "application/json; charset=utf-8" }));

/*
Sample: POST /api/myproblems/<workspace>/update_code.json (and code_debug/code_submit)
{
  "status": 0,
  "message": "success"
}
*/
const MyproblemSimpleResponse = Schema.Struct({
  status: Schema.Int,
  message: StringValue,
});

/*
Sample: GET /api/myproblems/<workspace>/result.json?mode=submit&zzud=<login>
{
  "id": 51476452,
  "status": 0,
  "language": "python",
  "error_line": null,
  "error_msg": "<base64 or plain output>",
  "input": "<sample or hidden>",
  "output": "<base64 or plain output>",
  "execute_time": 224,
  "execute_memory": 8192,
  "passed": true,
  "is_file": false,
  "expected_output": "<base64 or plain expected output>",
  "time_better_than": 0,
  "memory_better_than": 0
}
*/
const MyproblemResultData = Schema.Struct({
  id: Schema.optionalKey(Schema.NullishOr(Schema.Int)),
  status: Schema.optionalKey(Schema.NullishOr(Schema.Int)),
  language: Schema.optionalKey(Schema.NullishOr(Schema.String)),
  error_line: Schema.optionalKey(Schema.NullishOr(Schema.Int)),
  error_msg: Schema.optionalKey(Schema.NullishOr(Schema.String)),
  input: Schema.optionalKey(Schema.NullishOr(Schema.String)),
  output: Schema.optionalKey(Schema.NullishOr(Schema.String)),
  execute_time: Schema.optionalKey(Schema.NullishOr(Schema.Number)),
  execute_memory: Schema.optionalKey(Schema.NullishOr(Schema.Number)),
  passed: Schema.optionalKey(Schema.NullishOr(Schema.Boolean)),
  is_file: Schema.optionalKey(Schema.NullishOr(Schema.Boolean)),
  expected_output: Schema.optionalKey(Schema.NullishOr(Schema.String)),
  time_better_than: Schema.optionalKey(Schema.NullishOr(Schema.Number)),
  memory_better_than: Schema.optionalKey(Schema.NullishOr(Schema.Number)),
});

/*
Sample: GET /api/myproblems/<workspace>/result.json?mode=submit&zzud=<login>
While evaluating:
{
  "status": 1,
  "message": "正在评测中"
}
After completion:
{
  "status": 0,
  "message": "评测完成",
  "data": "<MyproblemResultData>"
}
*/
const MyproblemResultResponse = Schema.Struct({
  status: Schema.Int,
  message: StringValue,
  data: Schema.optionalKey(Schema.NullishOr(MyproblemResultData)),
});

export const Myproblem = HttpApiGroup.make("Myproblem")
  .add(
    HttpApiEndpoint.get("start", "/api/problems/:identifier/start.json", {
      params: MyproblemIdentifierParams,
      query: {
        zzud: StringValue,
      },
      success: MyproblemStartResponse,
    }),
  )
  .add(
    HttpApiEndpoint.get("detail", "/api/myproblems/:identifier.json", {
      params: MyproblemIdentifierParams,
      query: {
        exercise_id: StringValue,
        zzud: StringValue,
      },
      success: MyproblemDetailResponse,
    }),
  )
  .add(
    HttpApiEndpoint.post("updateCode", "/api/myproblems/:identifier/update_code.json", {
      params: MyproblemIdentifierParams,
      query: {
        zzud: StringValue,
      },
      payload: MyproblemUpdateCodePayload,
      success: MyproblemSimpleResponse,
    }),
  )
  .add(
    HttpApiEndpoint.post("codeDebug", "/api/myproblems/:identifier/code_debug.json", {
      params: MyproblemIdentifierParams,
      query: {
        zzud: StringValue,
      },
      payload: MyproblemCodeDebugPayload,
      success: MyproblemSimpleResponse,
    }),
  )
  .add(
    HttpApiEndpoint.post("codeSubmit", "/api/myproblems/:identifier/code_submit.json", {
      params: MyproblemIdentifierParams,
      query: {
        zzud: StringValue,
      },
      payload: MyproblemCodeSubmitPayload,
      success: MyproblemSimpleResponse,
    }),
  )
  .add(
    HttpApiEndpoint.get("result", "/api/myproblems/:identifier/result.json", {
      params: MyproblemIdentifierParams,
      query: {
        mode: StringValue,
        zzud: StringValue,
      },
      success: MyproblemResultResponse,
    }),
  );
