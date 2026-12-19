import { Schema } from "effect";

// Sample: GET /mycourse/backclazzdata?view=json&rss=1
// { "id": 100001, "name": "Database Design", "teacherfactor": "Teacher A", "belongSchoolId": "1000", "coursestate": 0, "createtime": 1700000000000, "defaultShowCatalog": 0, "sectionId": 0, "smartCourseState": 0, "appData": 0, "isCourseSquare": 0, "schools": "", "courseSquareUrl": "https://example.invalid/plaza", "imageurl": "https://example.invalid/cover.png" }
export const ChaoxingCourseItem = Schema.Struct({
  id: Schema.Number,
  name: Schema.String,
  teacherfactor: Schema.String,
  belongSchoolId: Schema.String,
  coursestate: Schema.Number,
  createtime: Schema.Number,
  defaultShowCatalog: Schema.optionalKey(Schema.Number),
  sectionId: Schema.optionalKey(Schema.Number),
  smartCourseState: Schema.optionalKey(Schema.Number),
  appData: Schema.optionalKey(Schema.Number),
  isCourseSquare: Schema.optionalKey(Schema.Number),
  schools: Schema.optionalKey(Schema.String),
  courseSquareUrl: Schema.optionalKey(Schema.String),
  imageurl: Schema.optionalKey(Schema.String),
  appInfo: Schema.optionalKey(Schema.String),
});

// Sample: GET /mycourse/backclazzdata?view=json&rss=1
// { "studentcount": 30, "chatid": "100000001", "isFiled": 0, "isthirdaq": 0, "isstart": true, "isretire": 1, "name": "Class 1", "course": { "data": [] }, "roletype": 3, "id": 200001, "state": 0, "cpi": 300001, "bbsid": "00000000000000000000000000000000", "isSquare": 0 }
export const ChaoxingChannelContent = Schema.Struct({
  id: Schema.Number,
  name: Schema.String,
  cpi: Schema.Number,
  roletype: Schema.Number,
  state: Schema.Number,
  isFiled: Schema.Number,
  isretire: Schema.Number,
  isstart: Schema.Boolean,
  studentcount: Schema.Number,
  chatid: Schema.optionalKey(Schema.String),
  bbsid: Schema.optionalKey(Schema.String),
  isthirdaq: Schema.optionalKey(Schema.Number),
  isSquare: Schema.optionalKey(Schema.Number),
  beginDate: Schema.optionalKey(Schema.String),
  endDate: Schema.optionalKey(Schema.String),
  course: Schema.Struct({
    data: Schema.Array(ChaoxingCourseItem),
  }),
});

// Sample: GET /mycourse/backclazzdata?view=json&rss=1
// { "cfid": -1, "norder": 1, "cataName": "课程", "cataid": "100000002", "id": 0, "cpi": 300001, "key": 200001, "topsign": 0, "content": { "id": 200001, "name": "Class 1", "cpi": 300001, "roletype": 3, "state": 0, "isFiled": 0, "isretire": 1, "isstart": true, "studentcount": 30, "course": { "data": [] } } }
export const ChaoxingChannel = Schema.Struct({
  cfid: Schema.Number,
  norder: Schema.Number,
  cataName: Schema.String,
  cataid: Schema.String,
  id: Schema.Number,
  cpi: Schema.Number,
  key: Schema.Number,
  topsign: Schema.Number,
  content: ChaoxingChannelContent,
});

// Sample: GET /mycourse/backclazzdata?view=json&rss=1
// { "result": 1, "msg": "获取成功", "channelList": [], "mcode": "", "createcourse": 0, "teacherEndCourse": 0, "showEndCourse": 1, "hasMore": false, "stuEndCourse": 1 }
export const ChaoxingBackClazzResponse = Schema.Struct({
  result: Schema.Number,
  msg: Schema.String,
  channelList: Schema.Array(ChaoxingChannel),
  mcode: Schema.optionalKey(Schema.String),
  createcourse: Schema.optionalKey(Schema.Number),
  teacherEndCourse: Schema.optionalKey(Schema.Number),
  showEndCourse: Schema.optionalKey(Schema.Number),
  hasMore: Schema.optionalKey(Schema.Boolean),
  stuEndCourse: Schema.optionalKey(Schema.Number),
});

export type ChaoxingCourseItem = typeof ChaoxingCourseItem.Type;
export type ChaoxingChannel = typeof ChaoxingChannel.Type;
export type ChaoxingBackClazzResponse = typeof ChaoxingBackClazzResponse.Type;
