import { Schema } from "effect";

// Sample: POST /fanyalogin
// { "url": "http%3A%2F%2Fi.mooc.chaoxing.com", "status": true }
export const ChaoxingLoginResponse = Schema.Struct({
  status: Schema.Boolean,
  url: Schema.optionalKey(Schema.String),
  msg2: Schema.optionalKey(Schema.String),
  mes: Schema.optionalKey(Schema.String),
  type: Schema.optionalKey(Schema.Union([Schema.Number, Schema.String])),
});

export type ChaoxingLoginResponse = typeof ChaoxingLoginResponse.Type;
