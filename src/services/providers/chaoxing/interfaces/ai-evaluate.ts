import { Schema } from "effect";

// Sample: GET /mooc2-ans/ai-evaluate/v2/answer/load-data
// { "type": 1, "title": "中期检查报告", "requirement": "撰写报告并上传", "startTime": "2026-11-05 14:17", "endTime": "2026-12-31 23:59", "answerScore": 90, "answerCount": 1, "remainAnswerCount": 99, "answerCountLimit": 100, "taskEndedFlag": "0", "isClazzClosed": false }
export const ChaoxingAiEvaluateData = Schema.Struct({
  type: Schema.Number,
  title: Schema.String,
  requirement: Schema.String,
  libraryUuid: Schema.optionalKey(Schema.String),
  publishRelationUuid: Schema.optionalKey(Schema.String),
  startTime: Schema.optionalKey(Schema.String),
  endTime: Schema.optionalKey(Schema.String),
  taskEndedFlag: Schema.optionalKey(Schema.String),
  isClazzClosed: Schema.optionalKey(Schema.Boolean),
  answerScore: Schema.optionalKey(Schema.NullOr(Schema.Number)),
  answerCount: Schema.optionalKey(Schema.Number),
  scoreCount: Schema.optionalKey(Schema.Number),
  remainAnswerCount: Schema.optionalKey(Schema.Number),
  remainScoreCount: Schema.optionalKey(Schema.Number),
  answerCountLimit: Schema.optionalKey(Schema.Number),
});

// Sample: GET /mooc2-ans/ai-evaluate/v2/answer/load-data
// { "status": true, "errorCode": 0, "errorMsg": "", "data": { "type": 1, "title": "中期检查报告", "requirement": "撰写报告并上传" } }
export const ChaoxingAiEvaluateResponse = Schema.Struct({
  status: Schema.Boolean,
  errorCode: Schema.optionalKey(Schema.Number),
  errorMsg: Schema.optionalKey(Schema.String),
  data: ChaoxingAiEvaluateData,
});

export type ChaoxingAiEvaluateData = typeof ChaoxingAiEvaluateData.Type;
export type ChaoxingAiEvaluateResponse = typeof ChaoxingAiEvaluateResponse.Type;
