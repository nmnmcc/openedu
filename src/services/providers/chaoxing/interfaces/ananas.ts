import { Schema } from "effect";

// Sample: GET /ananas/status/:objectId
// { "objectid": "00000000000000000000000000000000", "filename": "guide.pdf", "download": "http://d0.cldisk.com/download/0000", "length": 102400, "pagenum": 10, "status": "success", "pdf": "https://example.invalid/doc.pdf", "http": "http://example.invalid/read" }
export const ChaoxingAnanasStatus = Schema.Struct({
  objectid: Schema.String,
  filename: Schema.String,
  download: Schema.String,
  status: Schema.String,
  length: Schema.optionalKey(Schema.Number),
  pagenum: Schema.optionalKey(Schema.Number),
  pdf: Schema.optionalKey(Schema.String),
  http: Schema.optionalKey(Schema.String),
  crc: Schema.optionalKey(Schema.String),
});

export type ChaoxingAnanasStatus = typeof ChaoxingAnanasStatus.Type;
