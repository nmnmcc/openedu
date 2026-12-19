import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api";

const StringValue = Schema.String;

const MyshixunRequestParams = {
  myshixunId: StringValue,
};

/*
Sample: POST /api/myshixuns/iwk6hzbgyf/reset_repository.json
{
  "status": 0,
  "message": "success"
}
*/
const SimpleResponse = Schema.Struct({
  status: Schema.Int,
  message: Schema.String,
});

/*
Sample: POST /api/myshixuns/iwk6hzbgyf/update_file.json
{
  "path": "case1/code.sh",
  "evaluate": 0,
  "content": "<file content>",
  "game_id": 224796106,
  "tab_type": 1,
  "exercise_id": null,
  "homework_common_id": "3487324",
  "extras": {
    "exercise_id": "",
    "question_id": "",
    "challenge_id": 3475325,
    "subject_id": "",
    "homework_common_id": "3487324",
    "competition_entry_id": "",
    "currentUserId": 123
  }
}
*/
const UpdateFilePayload = Schema.Struct({
  path: StringValue,
  evaluate: Schema.Int,
  content: Schema.String,
  game_id: Schema.Int,
  tab_type: Schema.Int,
  exercise_id: Schema.optionalKey(Schema.NullishOr(Schema.String)),
  homework_common_id: StringValue,
  extras: Schema.Struct({
    exercise_id: Schema.String,
    question_id: Schema.String,
    challenge_id: Schema.Int,
    subject_id: Schema.String,
    homework_common_id: StringValue,
    competition_entry_id: Schema.String,
    currentUserId: Schema.Int,
  }),
}).pipe(HttpApiSchema.asJson({ contentType: "application/json; charset=utf-8" }));

/*
Sample: POST /api/myshixuns/iwk6hzbgyf/update_file.json
{
  "content": {
    "commitID": "<commit sha>",
    "size": 127
  },
  "resubmit": "",
  "sec_key": "",
  "content_modified": 0
}
*/
const UpdateFileSuccessResponse = Schema.Struct({
  content: Schema.Struct({
    commitID: Schema.String,
    size: Schema.Int,
  }),
  resubmit: Schema.optionalKey(Schema.NullishOr(Schema.String)),
  sec_key: Schema.optionalKey(Schema.NullishOr(Schema.String)),
  content_modified: Schema.Int,
});

/*
Sample: POST /api/myshixuns/iwk6hzbgyf/update_file.json
{
  "status": -1,
  "message": "非学员代码文件，不允许修改！"
}
*/
const UpdateFileErrorResponse = Schema.Struct({
  status: Schema.Int,
  message: Schema.String,
});

/*
Sample: POST /api/myshixuns/iwk6hzbgyf/update_file.json
{
  "content": {
    "commitID": "<commit sha>",
    "size": 127
  },
  "resubmit": "",
  "sec_key": "",
  "content_modified": 0
}

Sample: POST /api/myshixuns/iwk6hzbgyf/update_file.json
{
  "status": -1,
  "message": "非学员代码文件，不允许修改！"
}
*/
const UpdateFileResponse = Schema.Union([UpdateFileSuccessResponse, UpdateFileErrorResponse]);

/*
Sample: POST /api/myshixuns/iwk6hzbgyf/reset_repository.json
{
  "challenge_id": 3475325,
  "homework_common_id": "3487324"
}
*/
const ResetRepositoryPayload = Schema.Struct({
  challenge_id: Schema.Int,
  homework_common_id: StringValue,
}).pipe(HttpApiSchema.asJson({ contentType: "application/json; charset=utf-8" }));

/*
Sample: POST /api/myshixuns/iwk6hzbgyf/repository.json
{}
*/
const RepositoryPayload = Schema.Struct({
  path: Schema.optionalKey(Schema.NullishOr(Schema.String)),
}).pipe(HttpApiSchema.asJson({ contentType: "application/json; charset=utf-8" }));

/*
Sample: POST /api/myshixuns/iwk6hzbgyf/repository.json
{
  "trees": [
    {
      "name": "case1",
      "type": "tree"
    }
  ]
}
*/
const RepositoryResponse = Schema.Struct({
  trees: Schema.Array(
    Schema.Struct({
      name: Schema.String,
      type: Schema.String,
    }),
  ),
});

/*
Sample: GET /api/myshixuns/64773861/version_repository_delete.json
{
  "status": 0,
  "message": "success",
  "delete_expired": false
}
*/
const VersionRepositoryDeleteResponse = Schema.Struct({
  status: Schema.Int,
  message: Schema.String,
  delete_expired: Schema.Boolean,
});

/*
Sample: GET /api/myshixuns/iwk6hzbgyf/start.json
{
  "status": 0,
  "message": "success",
  "data": {
    "host": "<ssh host>",
    "port": "12345",
    "username": "<ssh username>",
    "password": "<ssh password>",
    "ssh_address": "<ssh address>",
    "remaining_time": 1800000
  }
}
*/
const StartResponse = Schema.Struct({
  status: Schema.Int,
  message: Schema.String,
  data: Schema.Struct({
    host: Schema.String,
    password: Schema.String,
    port: Schema.String,
    remaining_time: Schema.Int,
    ssh_address: Schema.String,
    username: Schema.String,
  }),
});

/*
Sample: GET /api/myshixuns/iwk6hzbgyf/get_remaining_time.json
{
  "status": 0,
  "message": "success",
  "data": {
    "remainingTime": 1378000
  }
}
*/
const RemainingTimeResponse = Schema.Struct({
  status: Schema.Int,
  message: Schema.String,
  data: Schema.Struct({
    remainingTime: Schema.Int,
  }),
});

export const Myshixun = HttpApiGroup.make("Myshixun")
  .add(
    HttpApiEndpoint.post("updateFile", "/api/myshixuns/:myshixunId/update_file.json", {
      params: MyshixunRequestParams,
      query: {
        zzud: StringValue,
      },
      payload: UpdateFilePayload,
      success: UpdateFileResponse,
    }),
  )
  .add(
    HttpApiEndpoint.get("start", "/api/myshixuns/:myshixunId/start.json", {
      params: MyshixunRequestParams,
      query: {
        shixun_environment_id: Schema.Int,
        tab_type: Schema.Int,
        game_id: Schema.Int,
        homework_common_id: StringValue,
        zzud: StringValue,
      },
      success: StartResponse,
    }),
  )
  .add(
    HttpApiEndpoint.get("getRemainingTime", "/api/myshixuns/:myshixunId/get_remaining_time.json", {
      params: MyshixunRequestParams,
      query: {
        zzud: StringValue,
      },
      success: RemainingTimeResponse,
    }),
  )
  .add(
    HttpApiEndpoint.get("versionRepositoryDelete", "/api/myshixuns/:myshixunId/version_repository_delete.json", {
      params: MyshixunRequestParams,
      query: {
        zzud: StringValue,
      },
      success: VersionRepositoryDeleteResponse,
    }),
  )
  .add(
    HttpApiEndpoint.post("resetRepository", "/api/myshixuns/:myshixunId/reset_repository.json", {
      params: MyshixunRequestParams,
      query: {
        zzud: StringValue,
      },
      payload: ResetRepositoryPayload,
      success: SimpleResponse,
    }),
  )
  .add(
    HttpApiEndpoint.post("repository", "/api/myshixuns/:myshixunId/repository.json", {
      params: MyshixunRequestParams,
      query: {
        zzud: StringValue,
      },
      payload: RepositoryPayload,
      success: RepositoryResponse,
    }),
  );
