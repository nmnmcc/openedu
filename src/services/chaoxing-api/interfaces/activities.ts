import { Schema } from "effect";

// Sample: GET /v2/apis/active/student/activelist
// { "id": 1000000001, "type": 77, "activeType": 77, "nameOne": "Sample Activity", "nameFour": "剩余:10天", "status": 1, "userStatus": 1, "startTime": 1700000000000, "endTime": 1700864000000, "groupId": 1, "isLook": 1, "releaseNum": 0, "attendNum": 0, "flagLogo": false, "logo": "https://example.invalid/icon.png", "content": "{}" }
export const ChaoxingActivityItem = Schema.Struct({
  id: Schema.Number,
  type: Schema.Number,
  activeType: Schema.Number,
  nameOne: Schema.String,
  nameFour: Schema.optionalKey(Schema.String),
  status: Schema.Number,
  userStatus: Schema.Number,
  startTime: Schema.Number,
  endTime: Schema.optionalKey(Schema.NullOr(Schema.Number)),
  groupId: Schema.optionalKey(Schema.Number),
  isLook: Schema.optionalKey(Schema.Number),
  releaseNum: Schema.optionalKey(Schema.Number),
  attendNum: Schema.optionalKey(Schema.Number),
  flagLogo: Schema.optionalKey(Schema.Boolean),
  logo: Schema.optionalKey(Schema.String),
  content: Schema.optionalKey(Schema.NullOr(Schema.String)),
});

// Sample: GET /v2/apis/active/student/activelist
// { "result": 1, "msg": null, "data": { "readingDuration": 1, "activeList": [] } }
export const ChaoxingActivityListResponse = Schema.Struct({
  result: Schema.Number,
  msg: Schema.NullOr(Schema.String),
  data: Schema.Struct({
    readingDuration: Schema.optionalKey(Schema.Number),
    activeList: Schema.Array(ChaoxingActivityItem),
  }),
});

export type ChaoxingActivityItem = typeof ChaoxingActivityItem.Type;
export type ChaoxingActivityListResponse = typeof ChaoxingActivityListResponse.Type;
