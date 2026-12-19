import { Schema } from "effect";

// Sample: GET /apis/login/userLogin4Uname.do
// { "result": 1, "msg": { "fid": 1000, "uid": 100001, "puid": 100001, "uname": "student01", "name": "Zhang San", "schoolname": "Example University", "phone": "13800000000", "pic": "http://photo.chaoxing.com/p/100001_120", "studentcode": "00000001", "roleid": "3" } }
export const ChaoxingUserInfoMsg = Schema.Struct({
  fid: Schema.Number,
  uid: Schema.Number,
  puid: Schema.Number,
  uname: Schema.String,
  name: Schema.String,
  schoolname: Schema.optionalKey(Schema.String),
  phone: Schema.optionalKey(Schema.String),
  pic: Schema.optionalKey(Schema.String),
  studentcode: Schema.optionalKey(Schema.String),
  roleid: Schema.optionalKey(Schema.String),
  nick: Schema.optionalKey(Schema.String),
  sex: Schema.optionalKey(Schema.Number),
  isCertify: Schema.optionalKey(Schema.Number),
  dxfid: Schema.optionalKey(Schema.String),
  status: Schema.optionalKey(Schema.Number),
});

// Sample: GET /apis/login/userLogin4Uname.do
// { "result": 1, "msg": { "fid": 1000, "uid": 100001, "puid": 100001, "uname": "student01", "name": "Zhang San" } }
export const ChaoxingUserInfoResponse = Schema.Struct({
  result: Schema.Number,
  msg: ChaoxingUserInfoMsg,
});

export type ChaoxingUserInfoMsg = typeof ChaoxingUserInfoMsg.Type;
export type ChaoxingUserInfoResponse = typeof ChaoxingUserInfoResponse.Type;
