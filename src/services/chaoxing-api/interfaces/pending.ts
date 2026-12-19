import { Schema } from "effect";

// Sample: POST /mooc-ans/api/workTestPendingNew
// [{ "hasExamMsg": false, "classid": "200001", "hasCourseDataMsg": false, "hasWorkMsg": false }]
export const ChaoxingWorkTestPendingItem = Schema.Struct({
  classid: Schema.String,
  hasExamMsg: Schema.Boolean,
  hasCourseDataMsg: Schema.Boolean,
  hasWorkMsg: Schema.Boolean,
});

// Sample: POST /mooc-ans/api/workTestPendingNew
// [{ "hasExamMsg": false, "classid": "200001", "hasCourseDataMsg": false, "hasWorkMsg": false }]
export const ChaoxingWorkTestPendingResponse = Schema.Array(ChaoxingWorkTestPendingItem);

export type ChaoxingWorkTestPendingItem = typeof ChaoxingWorkTestPendingItem.Type;
export type ChaoxingWorkTestPendingResponse = typeof ChaoxingWorkTestPendingResponse.Type;
