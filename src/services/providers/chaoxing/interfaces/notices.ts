import { Schema } from "effect";

// Sample: POST /pc/notice/getNoticeList
// { "uuid": "$CACG$00000000-0000-0000-0000-000000000000", "title": "作业结束提醒", "content": "课程名称：示例课程", "createrName": "学习通知", "sendTime": "2026-12-03 00:02:47", "insertTime": 1700000000000, "isread": 1, "tag": "courseId100001", "attachment": "[]" }
export const ChaoxingNoticeItem = Schema.Struct({
  uuid: Schema.String,
  title: Schema.String,
  content: Schema.String,
  createrName: Schema.optionalKey(Schema.String),
  sendTime: Schema.optionalKey(Schema.String),
  insertTime: Schema.optionalKey(Schema.Number),
  isread: Schema.optionalKey(Schema.Number),
  tag: Schema.optionalKey(Schema.String),
  attachment: Schema.optionalKey(Schema.String),
});

// Sample: POST /pc/notice/getNoticeList
// { "status": true, "mySendNoticeCount": 0, "notices": { "lastPage": 0, "lastGetId": "0000000000000000", "list": [] } }
export const ChaoxingNoticeListResponse = Schema.Struct({
  status: Schema.Boolean,
  mySendNoticeCount: Schema.optionalKey(Schema.Number),
  notices: Schema.Struct({
    lastPage: Schema.Number,
    lastGetId: Schema.optionalKey(Schema.String),
    list: Schema.Array(ChaoxingNoticeItem),
  }),
});

export type ChaoxingNoticeItem = typeof ChaoxingNoticeItem.Type;
export type ChaoxingNoticeListResponse = typeof ChaoxingNoticeListResponse.Type;
