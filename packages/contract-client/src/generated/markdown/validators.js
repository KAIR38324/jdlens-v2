/** AUTO-GENERATED from approved CCR-14 local Markdown contract. Do not edit. */

var __getOwnPropNames = Object.getOwnPropertyNames;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};

// ../../node_modules/.pnpm/ajv@8.18.0/node_modules/ajv/dist/runtime/ucs2length.js
var require_ucs2length = __commonJS({
  "../../node_modules/.pnpm/ajv@8.18.0/node_modules/ajv/dist/runtime/ucs2length.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    function ucs2length(str) {
      const len = str.length;
      let length = 0;
      let pos = 0;
      let value;
      while (pos < len) {
        length++;
        value = str.charCodeAt(pos++);
        if (value >= 55296 && value <= 56319 && pos < len) {
          value = str.charCodeAt(pos);
          if ((value & 64512) === 56320)
            pos++;
        }
      }
      return length;
    }
    exports.default = ucs2length;
    ucs2length.code = 'require("ajv/dist/runtime/ucs2length").default';
  }
});

// ../../node_modules/.pnpm/ajv-formats@3.0.1_ajv@8.18.0/node_modules/ajv-formats/dist/formats.js
var require_formats = __commonJS({
  "../../node_modules/.pnpm/ajv-formats@3.0.1_ajv@8.18.0/node_modules/ajv-formats/dist/formats.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.formatNames = exports.fastFormats = exports.fullFormats = void 0;
    function fmtDef(validate, compare) {
      return { validate, compare };
    }
    exports.fullFormats = {
      // date: http://tools.ietf.org/html/rfc3339#section-5.6
      date: fmtDef(date, compareDate),
      // date-time: http://tools.ietf.org/html/rfc3339#section-5.6
      time: fmtDef(getTime(true), compareTime),
      "date-time": fmtDef(getDateTime(true), compareDateTime),
      "iso-time": fmtDef(getTime(), compareIsoTime),
      "iso-date-time": fmtDef(getDateTime(), compareIsoDateTime),
      // duration: https://tools.ietf.org/html/rfc3339#appendix-A
      duration: /^P(?!$)((\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+S)?)?|(\d+W)?)$/,
      uri,
      "uri-reference": /^(?:[a-z][a-z0-9+\-.]*:)?(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'"()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?(?:\?(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i,
      // uri-template: https://tools.ietf.org/html/rfc6570
      "uri-template": /^(?:(?:[^\x00-\x20"'<>%\\^`{|}]|%[0-9a-f]{2})|\{[+#./;?&=,!@|]?(?:[a-z0-9_]|%[0-9a-f]{2})+(?::[1-9][0-9]{0,3}|\*)?(?:,(?:[a-z0-9_]|%[0-9a-f]{2})+(?::[1-9][0-9]{0,3}|\*)?)*\})*$/i,
      // For the source: https://gist.github.com/dperini/729294
      // For test cases: https://mathiasbynens.be/demo/url-regex
      url: /^(?:https?|ftp):\/\/(?:\S+(?::\S*)?@)?(?:(?!(?:10|127)(?:\.\d{1,3}){3})(?!(?:169\.254|192\.168)(?:\.\d{1,3}){2})(?!172\.(?:1[6-9]|2\d|3[0-1])(?:\.\d{1,3}){2})(?:[1-9]\d?|1\d\d|2[01]\d|22[0-3])(?:\.(?:1?\d{1,2}|2[0-4]\d|25[0-5])){2}(?:\.(?:[1-9]\d?|1\d\d|2[0-4]\d|25[0-4]))|(?:(?:[a-z0-9\u{00a1}-\u{ffff}]+-)*[a-z0-9\u{00a1}-\u{ffff}]+)(?:\.(?:[a-z0-9\u{00a1}-\u{ffff}]+-)*[a-z0-9\u{00a1}-\u{ffff}]+)*(?:\.(?:[a-z\u{00a1}-\u{ffff}]{2,})))(?::\d{2,5})?(?:\/[^\s]*)?$/iu,
      email: /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i,
      hostname: /^(?=.{1,253}\.?$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[-0-9a-z]{0,61}[0-9a-z])?)*\.?$/i,
      // optimized https://www.safaribooksonline.com/library/view/regular-expressions-cookbook/9780596802837/ch07s16.html
      ipv4: /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/,
      ipv6: /^((([0-9a-f]{1,4}:){7}([0-9a-f]{1,4}|:))|(([0-9a-f]{1,4}:){6}(:[0-9a-f]{1,4}|((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){5}(((:[0-9a-f]{1,4}){1,2})|:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){4}(((:[0-9a-f]{1,4}){1,3})|((:[0-9a-f]{1,4})?:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){3}(((:[0-9a-f]{1,4}){1,4})|((:[0-9a-f]{1,4}){0,2}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){2}(((:[0-9a-f]{1,4}){1,5})|((:[0-9a-f]{1,4}){0,3}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){1}(((:[0-9a-f]{1,4}){1,6})|((:[0-9a-f]{1,4}){0,4}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(:(((:[0-9a-f]{1,4}){1,7})|((:[0-9a-f]{1,4}){0,5}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:)))$/i,
      regex,
      // uuid: http://tools.ietf.org/html/rfc4122
      uuid: /^(?:urn:uuid:)?[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i,
      // JSON-pointer: https://tools.ietf.org/html/rfc6901
      // uri fragment: https://tools.ietf.org/html/rfc3986#appendix-A
      "json-pointer": /^(?:\/(?:[^~/]|~0|~1)*)*$/,
      "json-pointer-uri-fragment": /^#(?:\/(?:[a-z0-9_\-.!$&'()*+,;:=@]|%[0-9a-f]{2}|~0|~1)*)*$/i,
      // relative JSON-pointer: http://tools.ietf.org/html/draft-luff-relative-json-pointer-00
      "relative-json-pointer": /^(?:0|[1-9][0-9]*)(?:#|(?:\/(?:[^~/]|~0|~1)*)*)$/,
      // the following formats are used by the openapi specification: https://spec.openapis.org/oas/v3.0.0#data-types
      // byte: https://github.com/miguelmota/is-base64
      byte,
      // signed 32 bit integer
      int32: { type: "number", validate: validateInt32 },
      // signed 64 bit integer
      int64: { type: "number", validate: validateInt64 },
      // C-type float
      float: { type: "number", validate: validateNumber },
      // C-type double
      double: { type: "number", validate: validateNumber },
      // hint to the UI to hide input strings
      password: true,
      // unchecked string payload
      binary: true
    };
    exports.fastFormats = {
      ...exports.fullFormats,
      date: fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\d$/, compareDate),
      time: fmtDef(/^(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)$/i, compareTime),
      "date-time": fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\dt(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)$/i, compareDateTime),
      "iso-time": fmtDef(/^(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)?$/i, compareIsoTime),
      "iso-date-time": fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\d[t\s](?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)?$/i, compareIsoDateTime),
      // uri: https://github.com/mafintosh/is-my-json-valid/blob/master/formats.js
      uri: /^(?:[a-z][a-z0-9+\-.]*:)(?:\/?\/)?[^\s]*$/i,
      "uri-reference": /^(?:(?:[a-z][a-z0-9+\-.]*:)?\/?\/)?(?:[^\\\s#][^\s#]*)?(?:#[^\\\s]*)?$/i,
      // email (sources from jsen validator):
      // http://stackoverflow.com/questions/201323/using-a-regular-expression-to-validate-an-email-address#answer-8829363
      // http://www.w3.org/TR/html5/forms.html#valid-e-mail-address (search for 'wilful violation')
      email: /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i
    };
    exports.formatNames = Object.keys(exports.fullFormats);
    function isLeapYear(year) {
      return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    }
    var DATE = /^(\d\d\d\d)-(\d\d)-(\d\d)$/;
    var DAYS = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    function date(str) {
      const matches = DATE.exec(str);
      if (!matches)
        return false;
      const year = +matches[1];
      const month = +matches[2];
      const day = +matches[3];
      return month >= 1 && month <= 12 && day >= 1 && day <= (month === 2 && isLeapYear(year) ? 29 : DAYS[month]);
    }
    function compareDate(d1, d2) {
      if (!(d1 && d2))
        return void 0;
      if (d1 > d2)
        return 1;
      if (d1 < d2)
        return -1;
      return 0;
    }
    var TIME = /^(\d\d):(\d\d):(\d\d(?:\.\d+)?)(z|([+-])(\d\d)(?::?(\d\d))?)?$/i;
    function getTime(strictTimeZone) {
      return function time(str) {
        const matches = TIME.exec(str);
        if (!matches)
          return false;
        const hr = +matches[1];
        const min = +matches[2];
        const sec = +matches[3];
        const tz = matches[4];
        const tzSign = matches[5] === "-" ? -1 : 1;
        const tzH = +(matches[6] || 0);
        const tzM = +(matches[7] || 0);
        if (tzH > 23 || tzM > 59 || strictTimeZone && !tz)
          return false;
        if (hr <= 23 && min <= 59 && sec < 60)
          return true;
        const utcMin = min - tzM * tzSign;
        const utcHr = hr - tzH * tzSign - (utcMin < 0 ? 1 : 0);
        return (utcHr === 23 || utcHr === -1) && (utcMin === 59 || utcMin === -1) && sec < 61;
      };
    }
    function compareTime(s1, s2) {
      if (!(s1 && s2))
        return void 0;
      const t1 = (/* @__PURE__ */ new Date("2020-01-01T" + s1)).valueOf();
      const t2 = (/* @__PURE__ */ new Date("2020-01-01T" + s2)).valueOf();
      if (!(t1 && t2))
        return void 0;
      return t1 - t2;
    }
    function compareIsoTime(t1, t2) {
      if (!(t1 && t2))
        return void 0;
      const a1 = TIME.exec(t1);
      const a2 = TIME.exec(t2);
      if (!(a1 && a2))
        return void 0;
      t1 = a1[1] + a1[2] + a1[3];
      t2 = a2[1] + a2[2] + a2[3];
      if (t1 > t2)
        return 1;
      if (t1 < t2)
        return -1;
      return 0;
    }
    var DATE_TIME_SEPARATOR = /t|\s/i;
    function getDateTime(strictTimeZone) {
      const time = getTime(strictTimeZone);
      return function date_time(str) {
        const dateTime = str.split(DATE_TIME_SEPARATOR);
        return dateTime.length === 2 && date(dateTime[0]) && time(dateTime[1]);
      };
    }
    function compareDateTime(dt1, dt2) {
      if (!(dt1 && dt2))
        return void 0;
      const d1 = new Date(dt1).valueOf();
      const d2 = new Date(dt2).valueOf();
      if (!(d1 && d2))
        return void 0;
      return d1 - d2;
    }
    function compareIsoDateTime(dt1, dt2) {
      if (!(dt1 && dt2))
        return void 0;
      const [d1, t1] = dt1.split(DATE_TIME_SEPARATOR);
      const [d2, t2] = dt2.split(DATE_TIME_SEPARATOR);
      const res = compareDate(d1, d2);
      if (res === void 0)
        return void 0;
      return res || compareTime(t1, t2);
    }
    var NOT_URI_FRAGMENT = /\/|:/;
    var URI = /^(?:[a-z][a-z0-9+\-.]*:)(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)(?:\?(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i;
    function uri(str) {
      return NOT_URI_FRAGMENT.test(str) && URI.test(str);
    }
    var BYTE = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/gm;
    function byte(str) {
      BYTE.lastIndex = 0;
      return BYTE.test(str);
    }
    var MIN_INT32 = -(2 ** 31);
    var MAX_INT32 = 2 ** 31 - 1;
    function validateInt32(value) {
      return Number.isInteger(value) && value <= MAX_INT32 && value >= MIN_INT32;
    }
    function validateInt64(value) {
      return Number.isInteger(value);
    }
    function validateNumber() {
      return true;
    }
    var Z_ANCHOR = /[^\\]\\Z/;
    function regex(str) {
      if (Z_ANCHOR.test(str))
        return false;
      try {
        new RegExp(str);
        return true;
      } catch (e) {
        return false;
      }
    }
  }
});

// <stdin>
var MarkdownParseResult = validate52;
var formats0 = /^(?:urn:uuid:)?[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
var pattern3 = new RegExp("^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$", "u");
var func1 = require_ucs2length().default;
var schema21 = { "$schema": "https://json-schema.org/draft/2020-12/schema", "$id": "https://schemas.jdlens.local/v2/Warning.schema.json", "title": "Warning", "type": "object", "additionalProperties": false, "properties": { "code": { "enum": ["PARSE_FILE_ORDER_UNCERTAIN", "CONTEXT_TRUNCATED", "CAPABILITY_DEGRADED", "FETCH_CONTENT_LOW_CONFIDENCE", "STRUCTURE_PARTIAL", "FACT_ITEM_DROPPED", "PROVIDER_CAPABILITY_LIMITED", "USAGE_UNAVAILABLE", "PARTIAL_RESULT", "NORMALIZATION_APPLIED"] }, "message": { "type": "string", "minLength": 1, "maxLength": 1e3 }, "severity": { "enum": ["info", "warning", "review_required"] }, "path": { "anyOf": [{ "type": "string", "pattern": "^(?:/(?:[^~/]|~0|~1)*)*$", "maxLength": 500 }, { "type": "null" }] }, "action": { "anyOf": [{ "type": "string", "minLength": 0, "maxLength": 1e3 }, { "type": "null" }] } }, "required": ["code", "message", "severity"], "x-jdlens-contract-version": "2.0.0", "x-jdlens-source-hashes": { "PRD-V2.0-P00.md": "63c3427facf171566e2d25106fff872b3dbbacf61c7a921d7185b961438b89e7", "TRD-Backend-V2.0.md": "1e61f79e087a749b151984e58fd3b8d52bb31dc17923c7ecbd44f15e1f76dc7e", "TRD-Frontend-V2.0.md": "f5de378814cb4095a5a52af416ba7b93cd33ee66eab6c818d7f5bd1de9041cbc", "M0-Frontend-Contract-Review.md": "3dc110801a9c26af036d5a839d60c39be7bfd0a8a7d6a120f910038e622f6684", "M0-Frontend-Contract-Candidate-Review.md": "8bc89218a3a83d258b9db8d507c7a9cac82ba9bcce9490723b6fb96ee5668846", "M0-Frontend-Contract-Delta-Review.md": "539c800a7ef870537797ec9e9e4718fbbb77010779e32e3d4c482990a8ad2375" } };
var pattern4 = new RegExp("^(?:/(?:[^~/]|~0|~1)*)*$", "u");
function validate54(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  ;
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate54.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.code === void 0) {
      const err0 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "code" }, message: "must have required property 'code'" };
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
    if (data.message === void 0) {
      const err1 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "message" }, message: "must have required property 'message'" };
      if (vErrors === null) {
        vErrors = [err1];
      } else {
        vErrors.push(err1);
      }
      errors++;
    }
    if (data.severity === void 0) {
      const err2 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "severity" }, message: "must have required property 'severity'" };
      if (vErrors === null) {
        vErrors = [err2];
      } else {
        vErrors.push(err2);
      }
      errors++;
    }
    for (const key0 in data) {
      if (!(key0 === "code" || key0 === "message" || key0 === "severity" || key0 === "path" || key0 === "action")) {
        const err3 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err3];
        } else {
          vErrors.push(err3);
        }
        errors++;
      }
    }
    if (data.code !== void 0) {
      let data0 = data.code;
      if (!(data0 === "PARSE_FILE_ORDER_UNCERTAIN" || data0 === "CONTEXT_TRUNCATED" || data0 === "CAPABILITY_DEGRADED" || data0 === "FETCH_CONTENT_LOW_CONFIDENCE" || data0 === "STRUCTURE_PARTIAL" || data0 === "FACT_ITEM_DROPPED" || data0 === "PROVIDER_CAPABILITY_LIMITED" || data0 === "USAGE_UNAVAILABLE" || data0 === "PARTIAL_RESULT" || data0 === "NORMALIZATION_APPLIED")) {
        const err4 = { instancePath: instancePath + "/code", schemaPath: "#/properties/code/enum", keyword: "enum", params: { allowedValues: schema21.properties.code.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err4];
        } else {
          vErrors.push(err4);
        }
        errors++;
      }
    }
    if (data.message !== void 0) {
      let data1 = data.message;
      if (typeof data1 === "string") {
        if (func1(data1) > 1e3) {
          const err5 = { instancePath: instancePath + "/message", schemaPath: "#/properties/message/maxLength", keyword: "maxLength", params: { limit: 1e3 }, message: "must NOT have more than 1000 characters" };
          if (vErrors === null) {
            vErrors = [err5];
          } else {
            vErrors.push(err5);
          }
          errors++;
        }
        if (func1(data1) < 1) {
          const err6 = { instancePath: instancePath + "/message", schemaPath: "#/properties/message/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
          if (vErrors === null) {
            vErrors = [err6];
          } else {
            vErrors.push(err6);
          }
          errors++;
        }
      } else {
        const err7 = { instancePath: instancePath + "/message", schemaPath: "#/properties/message/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err7];
        } else {
          vErrors.push(err7);
        }
        errors++;
      }
    }
    if (data.severity !== void 0) {
      let data2 = data.severity;
      if (!(data2 === "info" || data2 === "warning" || data2 === "review_required")) {
        const err8 = { instancePath: instancePath + "/severity", schemaPath: "#/properties/severity/enum", keyword: "enum", params: { allowedValues: schema21.properties.severity.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err8];
        } else {
          vErrors.push(err8);
        }
        errors++;
      }
    }
    if (data.path !== void 0) {
      let data3 = data.path;
      const _errs9 = errors;
      let valid1 = false;
      const _errs10 = errors;
      if (typeof data3 === "string") {
        if (func1(data3) > 500) {
          const err9 = { instancePath: instancePath + "/path", schemaPath: "#/properties/path/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 500 }, message: "must NOT have more than 500 characters" };
          if (vErrors === null) {
            vErrors = [err9];
          } else {
            vErrors.push(err9);
          }
          errors++;
        }
        if (!pattern4.test(data3)) {
          const err10 = { instancePath: instancePath + "/path", schemaPath: "#/properties/path/anyOf/0/pattern", keyword: "pattern", params: { pattern: "^(?:/(?:[^~/]|~0|~1)*)*$" }, message: 'must match pattern "^(?:/(?:[^~/]|~0|~1)*)*$"' };
          if (vErrors === null) {
            vErrors = [err10];
          } else {
            vErrors.push(err10);
          }
          errors++;
        }
      } else {
        const err11 = { instancePath: instancePath + "/path", schemaPath: "#/properties/path/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err11];
        } else {
          vErrors.push(err11);
        }
        errors++;
      }
      var _valid0 = _errs10 === errors;
      valid1 = valid1 || _valid0;
      const _errs12 = errors;
      if (data3 !== null) {
        const err12 = { instancePath: instancePath + "/path", schemaPath: "#/properties/path/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
        if (vErrors === null) {
          vErrors = [err12];
        } else {
          vErrors.push(err12);
        }
        errors++;
      }
      var _valid0 = _errs12 === errors;
      valid1 = valid1 || _valid0;
      if (!valid1) {
        const err13 = { instancePath: instancePath + "/path", schemaPath: "#/properties/path/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err13];
        } else {
          vErrors.push(err13);
        }
        errors++;
      } else {
        errors = _errs9;
        if (vErrors !== null) {
          if (_errs9) {
            vErrors.length = _errs9;
          } else {
            vErrors = null;
          }
        }
      }
    }
    if (data.action !== void 0) {
      let data4 = data.action;
      const _errs15 = errors;
      let valid2 = false;
      const _errs16 = errors;
      if (typeof data4 === "string") {
        if (func1(data4) > 1e3) {
          const err14 = { instancePath: instancePath + "/action", schemaPath: "#/properties/action/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 1e3 }, message: "must NOT have more than 1000 characters" };
          if (vErrors === null) {
            vErrors = [err14];
          } else {
            vErrors.push(err14);
          }
          errors++;
        }
        if (func1(data4) < 0) {
          const err15 = { instancePath: instancePath + "/action", schemaPath: "#/properties/action/anyOf/0/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
          if (vErrors === null) {
            vErrors = [err15];
          } else {
            vErrors.push(err15);
          }
          errors++;
        }
      } else {
        const err16 = { instancePath: instancePath + "/action", schemaPath: "#/properties/action/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err16];
        } else {
          vErrors.push(err16);
        }
        errors++;
      }
      var _valid1 = _errs16 === errors;
      valid2 = valid2 || _valid1;
      const _errs18 = errors;
      if (data4 !== null) {
        const err17 = { instancePath: instancePath + "/action", schemaPath: "#/properties/action/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
        if (vErrors === null) {
          vErrors = [err17];
        } else {
          vErrors.push(err17);
        }
        errors++;
      }
      var _valid1 = _errs18 === errors;
      valid2 = valid2 || _valid1;
      if (!valid2) {
        const err18 = { instancePath: instancePath + "/action", schemaPath: "#/properties/action/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err18];
        } else {
          vErrors.push(err18);
        }
        errors++;
      } else {
        errors = _errs15;
        if (vErrors !== null) {
          if (_errs15) {
            vErrors.length = _errs15;
          } else {
            vErrors = null;
          }
        }
      }
    }
  } else {
    const err19 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err19];
    } else {
      vErrors.push(err19);
    }
    errors++;
  }
  validate54.errors = vErrors;
  return errors === 0;
}
validate54.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
function validate53(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  ;
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate53.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.blockId === void 0) {
      const err0 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "blockId" }, message: "must have required property 'blockId'" };
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
    if (data.blockIndex === void 0) {
      const err1 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "blockIndex" }, message: "must have required property 'blockIndex'" };
      if (vErrors === null) {
        vErrors = [err1];
      } else {
        vErrors.push(err1);
      }
      errors++;
    }
    if (data.pageNumber === void 0) {
      const err2 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "pageNumber" }, message: "must have required property 'pageNumber'" };
      if (vErrors === null) {
        vErrors = [err2];
      } else {
        vErrors.push(err2);
      }
      errors++;
    }
    if (data.text === void 0) {
      const err3 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "text" }, message: "must have required property 'text'" };
      if (vErrors === null) {
        vErrors = [err3];
      } else {
        vErrors.push(err3);
      }
      errors++;
    }
    if (data.confidence === void 0) {
      const err4 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "confidence" }, message: "must have required property 'confidence'" };
      if (vErrors === null) {
        vErrors = [err4];
      } else {
        vErrors.push(err4);
      }
      errors++;
    }
    if (data.warnings === void 0) {
      const err5 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "warnings" }, message: "must have required property 'warnings'" };
      if (vErrors === null) {
        vErrors = [err5];
      } else {
        vErrors.push(err5);
      }
      errors++;
    }
    for (const key0 in data) {
      if (!(key0 === "blockId" || key0 === "blockIndex" || key0 === "pageNumber" || key0 === "text" || key0 === "bbox" || key0 === "styleHints" || key0 === "confidence" || key0 === "warnings")) {
        const err6 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err6];
        } else {
          vErrors.push(err6);
        }
        errors++;
      }
    }
    if (data.blockId !== void 0) {
      let data0 = data.blockId;
      if (typeof data0 === "string") {
        if (!pattern3.test(data0)) {
          const err7 = { instancePath: instancePath + "/blockId", schemaPath: "#/properties/blockId/pattern", keyword: "pattern", params: { pattern: "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, message: 'must match pattern "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$"' };
          if (vErrors === null) {
            vErrors = [err7];
          } else {
            vErrors.push(err7);
          }
          errors++;
        }
        if (!formats0.test(data0)) {
          const err8 = { instancePath: instancePath + "/blockId", schemaPath: "#/properties/blockId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
          if (vErrors === null) {
            vErrors = [err8];
          } else {
            vErrors.push(err8);
          }
          errors++;
        }
      } else {
        const err9 = { instancePath: instancePath + "/blockId", schemaPath: "#/properties/blockId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err9];
        } else {
          vErrors.push(err9);
        }
        errors++;
      }
    }
    if (data.blockIndex !== void 0) {
      let data1 = data.blockIndex;
      if (!(typeof data1 == "number" && (!(data1 % 1) && !isNaN(data1)) && isFinite(data1))) {
        const err10 = { instancePath: instancePath + "/blockIndex", schemaPath: "#/properties/blockIndex/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err10];
        } else {
          vErrors.push(err10);
        }
        errors++;
      }
      if (typeof data1 == "number" && isFinite(data1)) {
        if (data1 < 0 || isNaN(data1)) {
          const err11 = { instancePath: instancePath + "/blockIndex", schemaPath: "#/properties/blockIndex/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
          if (vErrors === null) {
            vErrors = [err11];
          } else {
            vErrors.push(err11);
          }
          errors++;
        }
      }
    }
    if (data.pageNumber !== void 0) {
      let data2 = data.pageNumber;
      const _errs9 = errors;
      let valid1 = false;
      const _errs10 = errors;
      if (!(typeof data2 == "number" && (!(data2 % 1) && !isNaN(data2)) && isFinite(data2))) {
        const err12 = { instancePath: instancePath + "/pageNumber", schemaPath: "#/properties/pageNumber/anyOf/0/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err12];
        } else {
          vErrors.push(err12);
        }
        errors++;
      }
      if (typeof data2 == "number" && isFinite(data2)) {
        if (data2 < 1 || isNaN(data2)) {
          const err13 = { instancePath: instancePath + "/pageNumber", schemaPath: "#/properties/pageNumber/anyOf/0/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
          if (vErrors === null) {
            vErrors = [err13];
          } else {
            vErrors.push(err13);
          }
          errors++;
        }
      }
      var _valid0 = _errs10 === errors;
      valid1 = valid1 || _valid0;
      const _errs12 = errors;
      if (data2 !== null) {
        const err14 = { instancePath: instancePath + "/pageNumber", schemaPath: "#/properties/pageNumber/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
        if (vErrors === null) {
          vErrors = [err14];
        } else {
          vErrors.push(err14);
        }
        errors++;
      }
      var _valid0 = _errs12 === errors;
      valid1 = valid1 || _valid0;
      if (!valid1) {
        const err15 = { instancePath: instancePath + "/pageNumber", schemaPath: "#/properties/pageNumber/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err15];
        } else {
          vErrors.push(err15);
        }
        errors++;
      } else {
        errors = _errs9;
        if (vErrors !== null) {
          if (_errs9) {
            vErrors.length = _errs9;
          } else {
            vErrors = null;
          }
        }
      }
    }
    if (data.text !== void 0) {
      let data3 = data.text;
      if (typeof data3 === "string") {
        if (func1(data3) > 2e4) {
          const err16 = { instancePath: instancePath + "/text", schemaPath: "#/properties/text/maxLength", keyword: "maxLength", params: { limit: 2e4 }, message: "must NOT have more than 20000 characters" };
          if (vErrors === null) {
            vErrors = [err16];
          } else {
            vErrors.push(err16);
          }
          errors++;
        }
        if (func1(data3) < 1) {
          const err17 = { instancePath: instancePath + "/text", schemaPath: "#/properties/text/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
          if (vErrors === null) {
            vErrors = [err17];
          } else {
            vErrors.push(err17);
          }
          errors++;
        }
      } else {
        const err18 = { instancePath: instancePath + "/text", schemaPath: "#/properties/text/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err18];
        } else {
          vErrors.push(err18);
        }
        errors++;
      }
    }
    if (data.bbox !== void 0) {
      let data4 = data.bbox;
      const _errs17 = errors;
      let valid2 = false;
      const _errs18 = errors;
      if (data4 && typeof data4 == "object" && !Array.isArray(data4)) {
        if (data4.x === void 0) {
          const err19 = { instancePath: instancePath + "/bbox", schemaPath: "#/properties/bbox/anyOf/0/required", keyword: "required", params: { missingProperty: "x" }, message: "must have required property 'x'" };
          if (vErrors === null) {
            vErrors = [err19];
          } else {
            vErrors.push(err19);
          }
          errors++;
        }
        if (data4.y === void 0) {
          const err20 = { instancePath: instancePath + "/bbox", schemaPath: "#/properties/bbox/anyOf/0/required", keyword: "required", params: { missingProperty: "y" }, message: "must have required property 'y'" };
          if (vErrors === null) {
            vErrors = [err20];
          } else {
            vErrors.push(err20);
          }
          errors++;
        }
        if (data4.width === void 0) {
          const err21 = { instancePath: instancePath + "/bbox", schemaPath: "#/properties/bbox/anyOf/0/required", keyword: "required", params: { missingProperty: "width" }, message: "must have required property 'width'" };
          if (vErrors === null) {
            vErrors = [err21];
          } else {
            vErrors.push(err21);
          }
          errors++;
        }
        if (data4.height === void 0) {
          const err22 = { instancePath: instancePath + "/bbox", schemaPath: "#/properties/bbox/anyOf/0/required", keyword: "required", params: { missingProperty: "height" }, message: "must have required property 'height'" };
          if (vErrors === null) {
            vErrors = [err22];
          } else {
            vErrors.push(err22);
          }
          errors++;
        }
        for (const key1 in data4) {
          if (!(key1 === "x" || key1 === "y" || key1 === "width" || key1 === "height")) {
            const err23 = { instancePath: instancePath + "/bbox", schemaPath: "#/properties/bbox/anyOf/0/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key1 }, message: "must NOT have additional properties" };
            if (vErrors === null) {
              vErrors = [err23];
            } else {
              vErrors.push(err23);
            }
            errors++;
          }
        }
        if (data4.x !== void 0) {
          let data5 = data4.x;
          if (!(typeof data5 == "number" && isFinite(data5))) {
            const err24 = { instancePath: instancePath + "/bbox/x", schemaPath: "#/properties/bbox/anyOf/0/properties/x/type", keyword: "type", params: { type: "number" }, message: "must be number" };
            if (vErrors === null) {
              vErrors = [err24];
            } else {
              vErrors.push(err24);
            }
            errors++;
          }
        }
        if (data4.y !== void 0) {
          let data6 = data4.y;
          if (!(typeof data6 == "number" && isFinite(data6))) {
            const err25 = { instancePath: instancePath + "/bbox/y", schemaPath: "#/properties/bbox/anyOf/0/properties/y/type", keyword: "type", params: { type: "number" }, message: "must be number" };
            if (vErrors === null) {
              vErrors = [err25];
            } else {
              vErrors.push(err25);
            }
            errors++;
          }
        }
        if (data4.width !== void 0) {
          let data7 = data4.width;
          if (typeof data7 == "number" && isFinite(data7)) {
            if (data7 < 0 || isNaN(data7)) {
              const err26 = { instancePath: instancePath + "/bbox/width", schemaPath: "#/properties/bbox/anyOf/0/properties/width/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
              if (vErrors === null) {
                vErrors = [err26];
              } else {
                vErrors.push(err26);
              }
              errors++;
            }
          } else {
            const err27 = { instancePath: instancePath + "/bbox/width", schemaPath: "#/properties/bbox/anyOf/0/properties/width/type", keyword: "type", params: { type: "number" }, message: "must be number" };
            if (vErrors === null) {
              vErrors = [err27];
            } else {
              vErrors.push(err27);
            }
            errors++;
          }
        }
        if (data4.height !== void 0) {
          let data8 = data4.height;
          if (typeof data8 == "number" && isFinite(data8)) {
            if (data8 < 0 || isNaN(data8)) {
              const err28 = { instancePath: instancePath + "/bbox/height", schemaPath: "#/properties/bbox/anyOf/0/properties/height/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
              if (vErrors === null) {
                vErrors = [err28];
              } else {
                vErrors.push(err28);
              }
              errors++;
            }
          } else {
            const err29 = { instancePath: instancePath + "/bbox/height", schemaPath: "#/properties/bbox/anyOf/0/properties/height/type", keyword: "type", params: { type: "number" }, message: "must be number" };
            if (vErrors === null) {
              vErrors = [err29];
            } else {
              vErrors.push(err29);
            }
            errors++;
          }
        }
      } else {
        const err30 = { instancePath: instancePath + "/bbox", schemaPath: "#/properties/bbox/anyOf/0/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err30];
        } else {
          vErrors.push(err30);
        }
        errors++;
      }
      var _valid1 = _errs18 === errors;
      valid2 = valid2 || _valid1;
      const _errs29 = errors;
      if (data4 !== null) {
        const err31 = { instancePath: instancePath + "/bbox", schemaPath: "#/properties/bbox/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
        if (vErrors === null) {
          vErrors = [err31];
        } else {
          vErrors.push(err31);
        }
        errors++;
      }
      var _valid1 = _errs29 === errors;
      valid2 = valid2 || _valid1;
      if (!valid2) {
        const err32 = { instancePath: instancePath + "/bbox", schemaPath: "#/properties/bbox/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err32];
        } else {
          vErrors.push(err32);
        }
        errors++;
      } else {
        errors = _errs17;
        if (vErrors !== null) {
          if (_errs17) {
            vErrors.length = _errs17;
          } else {
            vErrors = null;
          }
        }
      }
    }
    if (data.styleHints !== void 0) {
      let data9 = data.styleHints;
      if (Array.isArray(data9)) {
        if (data9.length > 20) {
          const err33 = { instancePath: instancePath + "/styleHints", schemaPath: "#/properties/styleHints/maxItems", keyword: "maxItems", params: { limit: 20 }, message: "must NOT have more than 20 items" };
          if (vErrors === null) {
            vErrors = [err33];
          } else {
            vErrors.push(err33);
          }
          errors++;
        }
        if (data9.length < 0) {
          const err34 = { instancePath: instancePath + "/styleHints", schemaPath: "#/properties/styleHints/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
          if (vErrors === null) {
            vErrors = [err34];
          } else {
            vErrors.push(err34);
          }
          errors++;
        }
        const len0 = data9.length;
        for (let i0 = 0; i0 < len0; i0++) {
          let data10 = data9[i0];
          if (typeof data10 === "string") {
            if (func1(data10) > 100) {
              const err35 = { instancePath: instancePath + "/styleHints/" + i0, schemaPath: "#/properties/styleHints/items/maxLength", keyword: "maxLength", params: { limit: 100 }, message: "must NOT have more than 100 characters" };
              if (vErrors === null) {
                vErrors = [err35];
              } else {
                vErrors.push(err35);
              }
              errors++;
            }
            if (func1(data10) < 1) {
              const err36 = { instancePath: instancePath + "/styleHints/" + i0, schemaPath: "#/properties/styleHints/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
              if (vErrors === null) {
                vErrors = [err36];
              } else {
                vErrors.push(err36);
              }
              errors++;
            }
          } else {
            const err37 = { instancePath: instancePath + "/styleHints/" + i0, schemaPath: "#/properties/styleHints/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err37];
            } else {
              vErrors.push(err37);
            }
            errors++;
          }
        }
      } else {
        const err38 = { instancePath: instancePath + "/styleHints", schemaPath: "#/properties/styleHints/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err38];
        } else {
          vErrors.push(err38);
        }
        errors++;
      }
    }
    if (data.confidence !== void 0) {
      let data11 = data.confidence;
      if (typeof data11 == "number" && isFinite(data11)) {
        if (data11 > 1 || isNaN(data11)) {
          const err39 = { instancePath: instancePath + "/confidence", schemaPath: "#/properties/confidence/maximum", keyword: "maximum", params: { comparison: "<=", limit: 1 }, message: "must be <= 1" };
          if (vErrors === null) {
            vErrors = [err39];
          } else {
            vErrors.push(err39);
          }
          errors++;
        }
        if (data11 < 0 || isNaN(data11)) {
          const err40 = { instancePath: instancePath + "/confidence", schemaPath: "#/properties/confidence/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
          if (vErrors === null) {
            vErrors = [err40];
          } else {
            vErrors.push(err40);
          }
          errors++;
        }
      } else {
        const err41 = { instancePath: instancePath + "/confidence", schemaPath: "#/properties/confidence/type", keyword: "type", params: { type: "number" }, message: "must be number" };
        if (vErrors === null) {
          vErrors = [err41];
        } else {
          vErrors.push(err41);
        }
        errors++;
      }
    }
    if (data.warnings !== void 0) {
      let data12 = data.warnings;
      if (Array.isArray(data12)) {
        if (data12.length > 20) {
          const err42 = { instancePath: instancePath + "/warnings", schemaPath: "#/properties/warnings/maxItems", keyword: "maxItems", params: { limit: 20 }, message: "must NOT have more than 20 items" };
          if (vErrors === null) {
            vErrors = [err42];
          } else {
            vErrors.push(err42);
          }
          errors++;
        }
        if (data12.length < 0) {
          const err43 = { instancePath: instancePath + "/warnings", schemaPath: "#/properties/warnings/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
          if (vErrors === null) {
            vErrors = [err43];
          } else {
            vErrors.push(err43);
          }
          errors++;
        }
        const len1 = data12.length;
        for (let i1 = 0; i1 < len1; i1++) {
          if (!validate54(data12[i1], { instancePath: instancePath + "/warnings/" + i1, parentData: data12, parentDataProperty: i1, rootData, dynamicAnchors })) {
            vErrors = vErrors === null ? validate54.errors : vErrors.concat(validate54.errors);
            errors = vErrors.length;
          }
        }
      } else {
        const err44 = { instancePath: instancePath + "/warnings", schemaPath: "#/properties/warnings/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err44];
        } else {
          vErrors.push(err44);
        }
        errors++;
      }
    }
  } else {
    const err45 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err45];
    } else {
      vErrors.push(err45);
    }
    errors++;
  }
  validate53.errors = vErrors;
  return errors === 0;
}
validate53.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
function validate52(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  ;
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate52.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.mediaType === void 0) {
      const err0 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "mediaType" }, message: "must have required property 'mediaType'" };
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
    if (data.sizeBytes === void 0) {
      const err1 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "sizeBytes" }, message: "must have required property 'sizeBytes'" };
      if (vErrors === null) {
        vErrors = [err1];
      } else {
        vErrors.push(err1);
      }
      errors++;
    }
    if (data.pageCount === void 0) {
      const err2 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "pageCount" }, message: "must have required property 'pageCount'" };
      if (vErrors === null) {
        vErrors = [err2];
      } else {
        vErrors.push(err2);
      }
      errors++;
    }
    if (data.blocks === void 0) {
      const err3 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "blocks" }, message: "must have required property 'blocks'" };
      if (vErrors === null) {
        vErrors = [err3];
      } else {
        vErrors.push(err3);
      }
      errors++;
    }
    if (data.warnings === void 0) {
      const err4 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "warnings" }, message: "must have required property 'warnings'" };
      if (vErrors === null) {
        vErrors = [err4];
      } else {
        vErrors.push(err4);
      }
      errors++;
    }
    for (const key0 in data) {
      if (!(key0 === "mediaType" || key0 === "sizeBytes" || key0 === "pageCount" || key0 === "blocks" || key0 === "warnings")) {
        const err5 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err5];
        } else {
          vErrors.push(err5);
        }
        errors++;
      }
    }
    if (data.mediaType !== void 0) {
      if ("text/markdown" !== data.mediaType) {
        const err6 = { instancePath: instancePath + "/mediaType", schemaPath: "#/properties/mediaType/const", keyword: "const", params: { allowedValue: "text/markdown" }, message: "must be equal to constant" };
        if (vErrors === null) {
          vErrors = [err6];
        } else {
          vErrors.push(err6);
        }
        errors++;
      }
    }
    if (data.sizeBytes !== void 0) {
      let data1 = data.sizeBytes;
      if (!(typeof data1 == "number" && (!(data1 % 1) && !isNaN(data1)) && isFinite(data1))) {
        const err7 = { instancePath: instancePath + "/sizeBytes", schemaPath: "#/properties/sizeBytes/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err7];
        } else {
          vErrors.push(err7);
        }
        errors++;
      }
      if (typeof data1 == "number" && isFinite(data1)) {
        if (data1 > 10485760 || isNaN(data1)) {
          const err8 = { instancePath: instancePath + "/sizeBytes", schemaPath: "#/properties/sizeBytes/maximum", keyword: "maximum", params: { comparison: "<=", limit: 10485760 }, message: "must be <= 10485760" };
          if (vErrors === null) {
            vErrors = [err8];
          } else {
            vErrors.push(err8);
          }
          errors++;
        }
        if (data1 < 1 || isNaN(data1)) {
          const err9 = { instancePath: instancePath + "/sizeBytes", schemaPath: "#/properties/sizeBytes/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
          if (vErrors === null) {
            vErrors = [err9];
          } else {
            vErrors.push(err9);
          }
          errors++;
        }
      }
    }
    if (data.pageCount !== void 0) {
      if (data.pageCount !== null) {
        const err10 = { instancePath: instancePath + "/pageCount", schemaPath: "#/properties/pageCount/type", keyword: "type", params: { type: "null" }, message: "must be null" };
        if (vErrors === null) {
          vErrors = [err10];
        } else {
          vErrors.push(err10);
        }
        errors++;
      }
    }
    if (data.blocks !== void 0) {
      let data3 = data.blocks;
      if (Array.isArray(data3)) {
        if (data3.length > 1) {
          const err11 = { instancePath: instancePath + "/blocks", schemaPath: "#/properties/blocks/maxItems", keyword: "maxItems", params: { limit: 1 }, message: "must NOT have more than 1 items" };
          if (vErrors === null) {
            vErrors = [err11];
          } else {
            vErrors.push(err11);
          }
          errors++;
        }
        if (data3.length < 1) {
          const err12 = { instancePath: instancePath + "/blocks", schemaPath: "#/properties/blocks/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" };
          if (vErrors === null) {
            vErrors = [err12];
          } else {
            vErrors.push(err12);
          }
          errors++;
        }
        const len0 = data3.length;
        for (let i0 = 0; i0 < len0; i0++) {
          let data4 = data3[i0];
          if (!validate53(data4, { instancePath: instancePath + "/blocks/" + i0, parentData: data3, parentDataProperty: i0, rootData, dynamicAnchors })) {
            vErrors = vErrors === null ? validate53.errors : vErrors.concat(validate53.errors);
            errors = vErrors.length;
          }
          if (data4 && typeof data4 == "object" && !Array.isArray(data4)) {
            if (data4.styleHints === void 0) {
              const err13 = { instancePath: instancePath + "/blocks/" + i0, schemaPath: "#/properties/blocks/items/allOf/1/required", keyword: "required", params: { missingProperty: "styleHints" }, message: "must have required property 'styleHints'" };
              if (vErrors === null) {
                vErrors = [err13];
              } else {
                vErrors.push(err13);
              }
              errors++;
            }
            if (data4.pageNumber !== void 0) {
              if (data4.pageNumber !== null) {
                const err14 = { instancePath: instancePath + "/blocks/" + i0 + "/pageNumber", schemaPath: "#/properties/blocks/items/allOf/1/properties/pageNumber/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                if (vErrors === null) {
                  vErrors = [err14];
                } else {
                  vErrors.push(err14);
                }
                errors++;
              }
            }
            if (data4.styleHints !== void 0) {
              let data6 = data4.styleHints;
              if (Array.isArray(data6)) {
                const _errs19 = errors;
                const len1 = data6.length;
                for (let i1 = 0; i1 < len1; i1++) {
                  const _errs20 = errors;
                  if ("source:markdown" !== data6[i1]) {
                    const err15 = { instancePath: instancePath + "/blocks/" + i0 + "/styleHints/" + i1, schemaPath: "#/properties/blocks/items/allOf/1/properties/styleHints/contains/const", keyword: "const", params: { allowedValue: "source:markdown" }, message: "must be equal to constant" };
                    if (vErrors === null) {
                      vErrors = [err15];
                    } else {
                      vErrors.push(err15);
                    }
                    errors++;
                  }
                  var valid5 = _errs20 === errors;
                  if (valid5) {
                    break;
                  }
                }
                if (!valid5) {
                  const err16 = { instancePath: instancePath + "/blocks/" + i0 + "/styleHints", schemaPath: "#/properties/blocks/items/allOf/1/properties/styleHints/contains", keyword: "contains", params: { minContains: 1 }, message: "must contain at least 1 valid item(s)" };
                  if (vErrors === null) {
                    vErrors = [err16];
                  } else {
                    vErrors.push(err16);
                  }
                  errors++;
                } else {
                  errors = _errs19;
                  if (vErrors !== null) {
                    if (_errs19) {
                      vErrors.length = _errs19;
                    } else {
                      vErrors = null;
                    }
                  }
                }
              } else {
                const err17 = { instancePath: instancePath + "/blocks/" + i0 + "/styleHints", schemaPath: "#/properties/blocks/items/allOf/1/properties/styleHints/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                if (vErrors === null) {
                  vErrors = [err17];
                } else {
                  vErrors.push(err17);
                }
                errors++;
              }
            }
          } else {
            const err18 = { instancePath: instancePath + "/blocks/" + i0, schemaPath: "#/properties/blocks/items/allOf/1/type", keyword: "type", params: { type: "object" }, message: "must be object" };
            if (vErrors === null) {
              vErrors = [err18];
            } else {
              vErrors.push(err18);
            }
            errors++;
          }
        }
      } else {
        const err19 = { instancePath: instancePath + "/blocks", schemaPath: "#/properties/blocks/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err19];
        } else {
          vErrors.push(err19);
        }
        errors++;
      }
    }
    if (data.warnings !== void 0) {
      let data8 = data.warnings;
      if (Array.isArray(data8)) {
        if (data8.length > 100) {
          const err20 = { instancePath: instancePath + "/warnings", schemaPath: "#/properties/warnings/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
          if (vErrors === null) {
            vErrors = [err20];
          } else {
            vErrors.push(err20);
          }
          errors++;
        }
        if (data8.length < 0) {
          const err21 = { instancePath: instancePath + "/warnings", schemaPath: "#/properties/warnings/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
          if (vErrors === null) {
            vErrors = [err21];
          } else {
            vErrors.push(err21);
          }
          errors++;
        }
        const len2 = data8.length;
        for (let i2 = 0; i2 < len2; i2++) {
          if (!validate54(data8[i2], { instancePath: instancePath + "/warnings/" + i2, parentData: data8, parentDataProperty: i2, rootData, dynamicAnchors })) {
            vErrors = vErrors === null ? validate54.errors : vErrors.concat(validate54.errors);
            errors = vErrors.length;
          }
        }
      } else {
        const err22 = { instancePath: instancePath + "/warnings", schemaPath: "#/properties/warnings/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err22];
        } else {
          vErrors.push(err22);
        }
        errors++;
      }
    }
  } else {
    const err23 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err23];
    } else {
      vErrors.push(err23);
    }
    errors++;
  }
  validate52.errors = vErrors;
  return errors === 0;
}
validate52.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
var ResumeImportTask = validate58;
var schema22 = { "$schema": "https://json-schema.org/draft/2020-12/schema", "$id": "https://schemas.jdlens.local/extensions/markdown-import/v1/ResumeImportTask.schema.json", "title": "ResumeImportTask", "type": "object", "additionalProperties": false, "properties": { "taskId": { "type": "string", "format": "uuid", "pattern": "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, "stage": { "enum": ["selected", "uploading", "extracting", "structuring", "reviewing", "committing", "completed", "failed", "cancelled", "unknown"] }, "progress": { "type": "number", "minimum": 0, "maximum": 1 }, "parseResult": { "anyOf": [{ "$ref": "https://schemas.jdlens.local/v2/FileParseResult.schema.json" }, { "$ref": "https://schemas.jdlens.local/extensions/markdown-import/v1/MarkdownParseResult.schema.json" }, { "type": "null" }] }, "structureResult": { "anyOf": [{ "$ref": "https://schemas.jdlens.local/v2/ResumeStructureResult.schema.json" }, { "type": "null" }] }, "reviewDraft": { "anyOf": [{ "$ref": "https://schemas.jdlens.local/v2/ResumeContent.schema.json" }, { "type": "null" }] }, "unclassifiedFragmentDecisions": { "type": "array", "items": { "type": "object", "additionalProperties": false, "properties": { "fragmentId": { "type": "string", "format": "uuid", "pattern": "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, "disposition": { "enum": ["pending", "included", "excluded", "mapped"] }, "targetField": { "anyOf": [{ "type": "string", "pattern": "^(?:/(?:[^~/]|~0|~1)*)*$", "maxLength": 500 }, { "type": "null" }] } }, "required": ["fragmentId", "disposition", "targetField"] }, "minItems": 0, "maxItems": 1e3 }, "error": { "anyOf": [{ "$ref": "https://schemas.jdlens.local/v2/ErrorObject.schema.json" }, { "type": "null" }] }, "expiresAt": { "type": "string", "format": "date-time" }, "updatedAt": { "type": "string", "format": "date-time" } }, "required": ["taskId", "stage", "progress", "parseResult", "structureResult", "reviewDraft", "unclassifiedFragmentDecisions", "error", "expiresAt", "updatedAt"], "x-jdlens-contract-version": "markdown-import/1", "x-jdlens-source-hashes": { "PRD-V2.0-P00.md": "63c3427facf171566e2d25106fff872b3dbbacf61c7a921d7185b961438b89e7", "TRD-Backend-V2.0.md": "1e61f79e087a749b151984e58fd3b8d52bb31dc17923c7ecbd44f15e1f76dc7e", "TRD-Frontend-V2.0.md": "f5de378814cb4095a5a52af416ba7b93cd33ee66eab6c818d7f5bd1de9041cbc", "M0-Frontend-Contract-Review.md": "3dc110801a9c26af036d5a839d60c39be7bfd0a8a7d6a120f910038e622f6684", "M0-Frontend-Contract-Candidate-Review.md": "8bc89218a3a83d258b9db8d507c7a9cac82ba9bcce9490723b6fb96ee5668846", "M0-Frontend-Contract-Delta-Review.md": "539c800a7ef870537797ec9e9e4718fbbb77010779e32e3d4c482990a8ad2375" } };
var func10 = Object.prototype.hasOwnProperty;
var formats36 = require_formats().fullFormats["date-time"];
var schema23 = { "$schema": "https://json-schema.org/draft/2020-12/schema", "$id": "https://schemas.jdlens.local/v2/FileParseResult.schema.json", "title": "FileParseResult", "type": "object", "additionalProperties": false, "properties": { "mediaType": { "enum": ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"] }, "sizeBytes": { "type": "integer", "minimum": 1, "maximum": 10485760 }, "pageCount": { "anyOf": [{ "type": "integer", "minimum": 1 }, { "type": "null" }] }, "blocks": { "type": "array", "items": { "$ref": "https://schemas.jdlens.local/v2/TextBlock.schema.json" }, "minItems": 1, "maxItems": 1e4 }, "warnings": { "type": "array", "items": { "$ref": "https://schemas.jdlens.local/v2/Warning.schema.json" }, "minItems": 0, "maxItems": 100 } }, "required": ["mediaType", "sizeBytes", "pageCount", "blocks", "warnings"], "x-jdlens-contract-version": "2.0.0", "x-jdlens-source-hashes": { "PRD-V2.0-P00.md": "63c3427facf171566e2d25106fff872b3dbbacf61c7a921d7185b961438b89e7", "TRD-Backend-V2.0.md": "1e61f79e087a749b151984e58fd3b8d52bb31dc17923c7ecbd44f15e1f76dc7e", "TRD-Frontend-V2.0.md": "f5de378814cb4095a5a52af416ba7b93cd33ee66eab6c818d7f5bd1de9041cbc", "M0-Frontend-Contract-Review.md": "3dc110801a9c26af036d5a839d60c39be7bfd0a8a7d6a120f910038e622f6684", "M0-Frontend-Contract-Candidate-Review.md": "8bc89218a3a83d258b9db8d507c7a9cac82ba9bcce9490723b6fb96ee5668846", "M0-Frontend-Contract-Delta-Review.md": "539c800a7ef870537797ec9e9e4718fbbb77010779e32e3d4c482990a8ad2375" } };
function validate59(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  ;
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate59.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.mediaType === void 0) {
      const err0 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "mediaType" }, message: "must have required property 'mediaType'" };
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
    if (data.sizeBytes === void 0) {
      const err1 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "sizeBytes" }, message: "must have required property 'sizeBytes'" };
      if (vErrors === null) {
        vErrors = [err1];
      } else {
        vErrors.push(err1);
      }
      errors++;
    }
    if (data.pageCount === void 0) {
      const err2 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "pageCount" }, message: "must have required property 'pageCount'" };
      if (vErrors === null) {
        vErrors = [err2];
      } else {
        vErrors.push(err2);
      }
      errors++;
    }
    if (data.blocks === void 0) {
      const err3 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "blocks" }, message: "must have required property 'blocks'" };
      if (vErrors === null) {
        vErrors = [err3];
      } else {
        vErrors.push(err3);
      }
      errors++;
    }
    if (data.warnings === void 0) {
      const err4 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "warnings" }, message: "must have required property 'warnings'" };
      if (vErrors === null) {
        vErrors = [err4];
      } else {
        vErrors.push(err4);
      }
      errors++;
    }
    for (const key0 in data) {
      if (!(key0 === "mediaType" || key0 === "sizeBytes" || key0 === "pageCount" || key0 === "blocks" || key0 === "warnings")) {
        const err5 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err5];
        } else {
          vErrors.push(err5);
        }
        errors++;
      }
    }
    if (data.mediaType !== void 0) {
      let data0 = data.mediaType;
      if (!(data0 === "application/pdf" || data0 === "application/vnd.openxmlformats-officedocument.wordprocessingml.document")) {
        const err6 = { instancePath: instancePath + "/mediaType", schemaPath: "#/properties/mediaType/enum", keyword: "enum", params: { allowedValues: schema23.properties.mediaType.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err6];
        } else {
          vErrors.push(err6);
        }
        errors++;
      }
    }
    if (data.sizeBytes !== void 0) {
      let data1 = data.sizeBytes;
      if (!(typeof data1 == "number" && (!(data1 % 1) && !isNaN(data1)) && isFinite(data1))) {
        const err7 = { instancePath: instancePath + "/sizeBytes", schemaPath: "#/properties/sizeBytes/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err7];
        } else {
          vErrors.push(err7);
        }
        errors++;
      }
      if (typeof data1 == "number" && isFinite(data1)) {
        if (data1 > 10485760 || isNaN(data1)) {
          const err8 = { instancePath: instancePath + "/sizeBytes", schemaPath: "#/properties/sizeBytes/maximum", keyword: "maximum", params: { comparison: "<=", limit: 10485760 }, message: "must be <= 10485760" };
          if (vErrors === null) {
            vErrors = [err8];
          } else {
            vErrors.push(err8);
          }
          errors++;
        }
        if (data1 < 1 || isNaN(data1)) {
          const err9 = { instancePath: instancePath + "/sizeBytes", schemaPath: "#/properties/sizeBytes/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
          if (vErrors === null) {
            vErrors = [err9];
          } else {
            vErrors.push(err9);
          }
          errors++;
        }
      }
    }
    if (data.pageCount !== void 0) {
      let data2 = data.pageCount;
      const _errs8 = errors;
      let valid1 = false;
      const _errs9 = errors;
      if (!(typeof data2 == "number" && (!(data2 % 1) && !isNaN(data2)) && isFinite(data2))) {
        const err10 = { instancePath: instancePath + "/pageCount", schemaPath: "#/properties/pageCount/anyOf/0/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err10];
        } else {
          vErrors.push(err10);
        }
        errors++;
      }
      if (typeof data2 == "number" && isFinite(data2)) {
        if (data2 < 1 || isNaN(data2)) {
          const err11 = { instancePath: instancePath + "/pageCount", schemaPath: "#/properties/pageCount/anyOf/0/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
          if (vErrors === null) {
            vErrors = [err11];
          } else {
            vErrors.push(err11);
          }
          errors++;
        }
      }
      var _valid0 = _errs9 === errors;
      valid1 = valid1 || _valid0;
      const _errs11 = errors;
      if (data2 !== null) {
        const err12 = { instancePath: instancePath + "/pageCount", schemaPath: "#/properties/pageCount/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
        if (vErrors === null) {
          vErrors = [err12];
        } else {
          vErrors.push(err12);
        }
        errors++;
      }
      var _valid0 = _errs11 === errors;
      valid1 = valid1 || _valid0;
      if (!valid1) {
        const err13 = { instancePath: instancePath + "/pageCount", schemaPath: "#/properties/pageCount/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err13];
        } else {
          vErrors.push(err13);
        }
        errors++;
      } else {
        errors = _errs8;
        if (vErrors !== null) {
          if (_errs8) {
            vErrors.length = _errs8;
          } else {
            vErrors = null;
          }
        }
      }
    }
    if (data.blocks !== void 0) {
      let data3 = data.blocks;
      if (Array.isArray(data3)) {
        if (data3.length > 1e4) {
          const err14 = { instancePath: instancePath + "/blocks", schemaPath: "#/properties/blocks/maxItems", keyword: "maxItems", params: { limit: 1e4 }, message: "must NOT have more than 10000 items" };
          if (vErrors === null) {
            vErrors = [err14];
          } else {
            vErrors.push(err14);
          }
          errors++;
        }
        if (data3.length < 1) {
          const err15 = { instancePath: instancePath + "/blocks", schemaPath: "#/properties/blocks/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" };
          if (vErrors === null) {
            vErrors = [err15];
          } else {
            vErrors.push(err15);
          }
          errors++;
        }
        const len0 = data3.length;
        for (let i0 = 0; i0 < len0; i0++) {
          if (!validate53(data3[i0], { instancePath: instancePath + "/blocks/" + i0, parentData: data3, parentDataProperty: i0, rootData, dynamicAnchors })) {
            vErrors = vErrors === null ? validate53.errors : vErrors.concat(validate53.errors);
            errors = vErrors.length;
          }
        }
      } else {
        const err16 = { instancePath: instancePath + "/blocks", schemaPath: "#/properties/blocks/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err16];
        } else {
          vErrors.push(err16);
        }
        errors++;
      }
    }
    if (data.warnings !== void 0) {
      let data5 = data.warnings;
      if (Array.isArray(data5)) {
        if (data5.length > 100) {
          const err17 = { instancePath: instancePath + "/warnings", schemaPath: "#/properties/warnings/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
          if (vErrors === null) {
            vErrors = [err17];
          } else {
            vErrors.push(err17);
          }
          errors++;
        }
        if (data5.length < 0) {
          const err18 = { instancePath: instancePath + "/warnings", schemaPath: "#/properties/warnings/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
          if (vErrors === null) {
            vErrors = [err18];
          } else {
            vErrors.push(err18);
          }
          errors++;
        }
        const len1 = data5.length;
        for (let i1 = 0; i1 < len1; i1++) {
          if (!validate54(data5[i1], { instancePath: instancePath + "/warnings/" + i1, parentData: data5, parentDataProperty: i1, rootData, dynamicAnchors })) {
            vErrors = vErrors === null ? validate54.errors : vErrors.concat(validate54.errors);
            errors = vErrors.length;
          }
        }
      } else {
        const err19 = { instancePath: instancePath + "/warnings", schemaPath: "#/properties/warnings/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err19];
        } else {
          vErrors.push(err19);
        }
        errors++;
      }
    }
  } else {
    const err20 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err20];
    } else {
      vErrors.push(err20);
    }
    errors++;
  }
  validate59.errors = vErrors;
  return errors === 0;
}
validate59.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
var schema25 = { "$schema": "https://json-schema.org/draft/2020-12/schema", "$id": "https://schemas.jdlens.local/v2/ResumeContent.schema.json", "title": "ResumeContent", "type": "object", "additionalProperties": false, "properties": { "basics": { "type": "object", "additionalProperties": false, "properties": { "fullName": { "type": "string", "minLength": 1, "maxLength": 200 }, "headline": { "type": "string", "minLength": 0, "maxLength": 300 }, "email": { "anyOf": [{ "type": "string", "format": "email" }, { "type": "null" }] }, "phone": { "anyOf": [{ "type": "string", "minLength": 0, "maxLength": 80 }, { "type": "null" }] }, "location": { "anyOf": [{ "type": "string", "minLength": 0, "maxLength": 200 }, { "type": "null" }] }, "summary": { "type": "string", "minLength": 0, "maxLength": 6e3 }, "links": { "type": "array", "items": { "type": "object", "additionalProperties": false, "properties": { "label": { "type": "string", "minLength": 1, "maxLength": 80 }, "url": { "type": "string", "format": "uri" } }, "required": ["label", "url"] }, "minItems": 0, "maxItems": 30 } }, "required": ["fullName", "summary"] }, "targetRoles": { "type": "array", "items": { "type": "string", "minLength": 1, "maxLength": 120 }, "minItems": 0, "maxItems": 20 }, "work": { "type": "array", "items": { "type": "object", "additionalProperties": false, "properties": { "itemId": { "type": "string", "format": "uuid", "pattern": "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, "title": { "type": "string", "minLength": 0, "maxLength": 300 }, "subtitle": { "type": "string", "minLength": 0, "maxLength": 300 }, "startDate": { "anyOf": [{ "$ref": "https://schemas.jdlens.local/v2/PartialDate.schema.json" }, { "type": "null" }] }, "endDate": { "anyOf": [{ "$ref": "https://schemas.jdlens.local/v2/PartialDate.schema.json" }, { "type": "null" }] }, "current": { "type": "boolean" }, "bullets": { "type": "array", "items": { "type": "string", "minLength": 1, "maxLength": 4e3 }, "minItems": 0, "maxItems": 100 }, "keywords": { "type": "array", "items": { "type": "string", "minLength": 1, "maxLength": 100 }, "minItems": 0, "maxItems": 100 }, "details": { "type": "object", "propertyNames": { "pattern": "^[A-Za-z][A-Za-z0-9_.-]{0,63}$" }, "additionalProperties": { "anyOf": [{ "type": "string", "minLength": 0, "maxLength": 2e3 }, { "type": "number" }, { "type": "boolean" }, { "type": "null" }] }, "maxProperties": 64, "x-jdlens-map": true } }, "required": ["itemId", "title", "bullets"] }, "minItems": 0, "maxItems": 100 }, "projects": { "type": "array", "items": { "type": "object", "additionalProperties": false, "properties": { "itemId": { "type": "string", "format": "uuid", "pattern": "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, "title": { "type": "string", "minLength": 0, "maxLength": 300 }, "subtitle": { "type": "string", "minLength": 0, "maxLength": 300 }, "startDate": { "anyOf": [{ "$ref": "https://schemas.jdlens.local/v2/PartialDate.schema.json" }, { "type": "null" }] }, "endDate": { "anyOf": [{ "$ref": "https://schemas.jdlens.local/v2/PartialDate.schema.json" }, { "type": "null" }] }, "current": { "type": "boolean" }, "bullets": { "type": "array", "items": { "type": "string", "minLength": 1, "maxLength": 4e3 }, "minItems": 0, "maxItems": 100 }, "keywords": { "type": "array", "items": { "type": "string", "minLength": 1, "maxLength": 100 }, "minItems": 0, "maxItems": 100 }, "details": { "type": "object", "propertyNames": { "pattern": "^[A-Za-z][A-Za-z0-9_.-]{0,63}$" }, "additionalProperties": { "anyOf": [{ "type": "string", "minLength": 0, "maxLength": 2e3 }, { "type": "number" }, { "type": "boolean" }, { "type": "null" }] }, "maxProperties": 64, "x-jdlens-map": true } }, "required": ["itemId", "title", "bullets"] }, "minItems": 0, "maxItems": 100 }, "education": { "type": "array", "items": { "type": "object", "additionalProperties": false, "properties": { "itemId": { "type": "string", "format": "uuid", "pattern": "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, "title": { "type": "string", "minLength": 0, "maxLength": 300 }, "subtitle": { "type": "string", "minLength": 0, "maxLength": 300 }, "startDate": { "anyOf": [{ "$ref": "https://schemas.jdlens.local/v2/PartialDate.schema.json" }, { "type": "null" }] }, "endDate": { "anyOf": [{ "$ref": "https://schemas.jdlens.local/v2/PartialDate.schema.json" }, { "type": "null" }] }, "current": { "type": "boolean" }, "bullets": { "type": "array", "items": { "type": "string", "minLength": 1, "maxLength": 4e3 }, "minItems": 0, "maxItems": 100 }, "keywords": { "type": "array", "items": { "type": "string", "minLength": 1, "maxLength": 100 }, "minItems": 0, "maxItems": 100 }, "details": { "type": "object", "propertyNames": { "pattern": "^[A-Za-z][A-Za-z0-9_.-]{0,63}$" }, "additionalProperties": { "anyOf": [{ "type": "string", "minLength": 0, "maxLength": 2e3 }, { "type": "number" }, { "type": "boolean" }, { "type": "null" }] }, "maxProperties": 64, "x-jdlens-map": true } }, "required": ["itemId", "title", "bullets"] }, "minItems": 0, "maxItems": 50 }, "skills": { "type": "array", "items": { "type": "object", "additionalProperties": false, "properties": { "itemId": { "type": "string", "format": "uuid", "pattern": "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, "title": { "type": "string", "minLength": 0, "maxLength": 300 }, "subtitle": { "type": "string", "minLength": 0, "maxLength": 300 }, "startDate": { "anyOf": [{ "$ref": "https://schemas.jdlens.local/v2/PartialDate.schema.json" }, { "type": "null" }] }, "endDate": { "anyOf": [{ "$ref": "https://schemas.jdlens.local/v2/PartialDate.schema.json" }, { "type": "null" }] }, "current": { "type": "boolean" }, "bullets": { "type": "array", "items": { "type": "string", "minLength": 1, "maxLength": 4e3 }, "minItems": 0, "maxItems": 100 }, "keywords": { "type": "array", "items": { "type": "string", "minLength": 1, "maxLength": 100 }, "minItems": 0, "maxItems": 100 }, "details": { "type": "object", "propertyNames": { "pattern": "^[A-Za-z][A-Za-z0-9_.-]{0,63}$" }, "additionalProperties": { "anyOf": [{ "type": "string", "minLength": 0, "maxLength": 2e3 }, { "type": "number" }, { "type": "boolean" }, { "type": "null" }] }, "maxProperties": 64, "x-jdlens-map": true } }, "required": ["itemId", "title", "bullets"] }, "minItems": 0, "maxItems": 100 }, "certifications": { "type": "array", "items": { "type": "object", "additionalProperties": false, "properties": { "itemId": { "type": "string", "format": "uuid", "pattern": "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, "title": { "type": "string", "minLength": 0, "maxLength": 300 }, "subtitle": { "type": "string", "minLength": 0, "maxLength": 300 }, "startDate": { "anyOf": [{ "$ref": "https://schemas.jdlens.local/v2/PartialDate.schema.json" }, { "type": "null" }] }, "endDate": { "anyOf": [{ "$ref": "https://schemas.jdlens.local/v2/PartialDate.schema.json" }, { "type": "null" }] }, "current": { "type": "boolean" }, "bullets": { "type": "array", "items": { "type": "string", "minLength": 1, "maxLength": 4e3 }, "minItems": 0, "maxItems": 100 }, "keywords": { "type": "array", "items": { "type": "string", "minLength": 1, "maxLength": 100 }, "minItems": 0, "maxItems": 100 }, "details": { "type": "object", "propertyNames": { "pattern": "^[A-Za-z][A-Za-z0-9_.-]{0,63}$" }, "additionalProperties": { "anyOf": [{ "type": "string", "minLength": 0, "maxLength": 2e3 }, { "type": "number" }, { "type": "boolean" }, { "type": "null" }] }, "maxProperties": 64, "x-jdlens-map": true } }, "required": ["itemId", "title", "bullets"] }, "minItems": 0, "maxItems": 50 }, "awards": { "type": "array", "items": { "type": "object", "additionalProperties": false, "properties": { "itemId": { "type": "string", "format": "uuid", "pattern": "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, "title": { "type": "string", "minLength": 0, "maxLength": 300 }, "subtitle": { "type": "string", "minLength": 0, "maxLength": 300 }, "startDate": { "anyOf": [{ "$ref": "https://schemas.jdlens.local/v2/PartialDate.schema.json" }, { "type": "null" }] }, "endDate": { "anyOf": [{ "$ref": "https://schemas.jdlens.local/v2/PartialDate.schema.json" }, { "type": "null" }] }, "current": { "type": "boolean" }, "bullets": { "type": "array", "items": { "type": "string", "minLength": 1, "maxLength": 4e3 }, "minItems": 0, "maxItems": 100 }, "keywords": { "type": "array", "items": { "type": "string", "minLength": 1, "maxLength": 100 }, "minItems": 0, "maxItems": 100 }, "details": { "type": "object", "propertyNames": { "pattern": "^[A-Za-z][A-Za-z0-9_.-]{0,63}$" }, "additionalProperties": { "anyOf": [{ "type": "string", "minLength": 0, "maxLength": 2e3 }, { "type": "number" }, { "type": "boolean" }, { "type": "null" }] }, "maxProperties": 64, "x-jdlens-map": true } }, "required": ["itemId", "title", "bullets"] }, "minItems": 0, "maxItems": 50 }, "languages": { "type": "array", "items": { "type": "object", "additionalProperties": false, "properties": { "itemId": { "type": "string", "format": "uuid", "pattern": "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, "title": { "type": "string", "minLength": 0, "maxLength": 300 }, "subtitle": { "type": "string", "minLength": 0, "maxLength": 300 }, "startDate": { "anyOf": [{ "$ref": "https://schemas.jdlens.local/v2/PartialDate.schema.json" }, { "type": "null" }] }, "endDate": { "anyOf": [{ "$ref": "https://schemas.jdlens.local/v2/PartialDate.schema.json" }, { "type": "null" }] }, "current": { "type": "boolean" }, "bullets": { "type": "array", "items": { "type": "string", "minLength": 1, "maxLength": 4e3 }, "minItems": 0, "maxItems": 100 }, "keywords": { "type": "array", "items": { "type": "string", "minLength": 1, "maxLength": 100 }, "minItems": 0, "maxItems": 100 }, "details": { "type": "object", "propertyNames": { "pattern": "^[A-Za-z][A-Za-z0-9_.-]{0,63}$" }, "additionalProperties": { "anyOf": [{ "type": "string", "minLength": 0, "maxLength": 2e3 }, { "type": "number" }, { "type": "boolean" }, { "type": "null" }] }, "maxProperties": 64, "x-jdlens-map": true } }, "required": ["itemId", "title", "bullets"] }, "minItems": 0, "maxItems": 30 }, "customSections": { "type": "array", "items": { "type": "object", "additionalProperties": false, "properties": { "sectionId": { "type": "string", "format": "uuid", "pattern": "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, "title": { "type": "string", "minLength": 1, "maxLength": 100 }, "items": { "type": "array", "items": { "type": "object", "additionalProperties": false, "properties": { "itemId": { "type": "string", "format": "uuid", "pattern": "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, "title": { "type": "string", "minLength": 0, "maxLength": 300 }, "subtitle": { "type": "string", "minLength": 0, "maxLength": 300 }, "startDate": { "anyOf": [{ "$ref": "https://schemas.jdlens.local/v2/PartialDate.schema.json" }, { "type": "null" }] }, "endDate": { "anyOf": [{ "$ref": "https://schemas.jdlens.local/v2/PartialDate.schema.json" }, { "type": "null" }] }, "current": { "type": "boolean" }, "bullets": { "type": "array", "items": { "type": "string", "minLength": 1, "maxLength": 4e3 }, "minItems": 0, "maxItems": 100 }, "keywords": { "type": "array", "items": { "type": "string", "minLength": 1, "maxLength": 100 }, "minItems": 0, "maxItems": 100 }, "details": { "type": "object", "propertyNames": { "pattern": "^[A-Za-z][A-Za-z0-9_.-]{0,63}$" }, "additionalProperties": { "anyOf": [{ "type": "string", "minLength": 0, "maxLength": 2e3 }, { "type": "number" }, { "type": "boolean" }, { "type": "null" }] }, "maxProperties": 64, "x-jdlens-map": true } }, "required": ["itemId", "title", "bullets"] }, "minItems": 0, "maxItems": 100 } }, "required": ["sectionId", "title", "items"] }, "minItems": 0, "maxItems": 30 } }, "required": ["basics", "work", "projects", "education", "skills"], "x-jdlens-contract-version": "2.0.0", "x-jdlens-source-hashes": { "PRD-V2.0-P00.md": "63c3427facf171566e2d25106fff872b3dbbacf61c7a921d7185b961438b89e7", "TRD-Backend-V2.0.md": "1e61f79e087a749b151984e58fd3b8d52bb31dc17923c7ecbd44f15e1f76dc7e", "TRD-Frontend-V2.0.md": "f5de378814cb4095a5a52af416ba7b93cd33ee66eab6c818d7f5bd1de9041cbc", "M0-Frontend-Contract-Review.md": "3dc110801a9c26af036d5a839d60c39be7bfd0a8a7d6a120f910038e622f6684", "M0-Frontend-Contract-Candidate-Review.md": "8bc89218a3a83d258b9db8d507c7a9cac82ba9bcce9490723b6fb96ee5668846", "M0-Frontend-Contract-Delta-Review.md": "539c800a7ef870537797ec9e9e4718fbbb77010779e32e3d4c482990a8ad2375" } };
var formats4 = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i;
var formats6 = require_formats().fullFormats.uri;
var pattern7 = new RegExp("^[A-Za-z][A-Za-z0-9_.-]{0,63}$", "u");
function validate66(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  ;
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate66.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  const _errs2 = errors;
  let valid1 = true;
  const _errs3 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing0;
    if (data.day === void 0 && (missing0 = "day")) {
      const err0 = {};
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
  }
  var _valid0 = _errs3 === errors;
  errors = _errs2;
  if (vErrors !== null) {
    if (_errs2) {
      vErrors.length = _errs2;
    } else {
      vErrors = null;
    }
  }
  if (_valid0) {
    const _errs4 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.month === void 0) {
        const err1 = { instancePath, schemaPath: "#/allOf/0/then/required", keyword: "required", params: { missingProperty: "month" }, message: "must have required property 'month'" };
        if (vErrors === null) {
          vErrors = [err1];
        } else {
          vErrors.push(err1);
        }
        errors++;
      }
    }
    var _valid0 = _errs4 === errors;
    valid1 = _valid0;
    if (valid1) {
      var props0 = {};
      props0.month = true;
      props0.day = true;
    }
  }
  if (!valid1) {
    const err2 = { instancePath, schemaPath: "#/allOf/0/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err2];
    } else {
      vErrors.push(err2);
    }
    errors++;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.year === void 0) {
      const err3 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "year" }, message: "must have required property 'year'" };
      if (vErrors === null) {
        vErrors = [err3];
      } else {
        vErrors.push(err3);
      }
      errors++;
    }
    for (const key0 in data) {
      if (!(key0 === "year" || key0 === "month" || key0 === "day")) {
        const err4 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err4];
        } else {
          vErrors.push(err4);
        }
        errors++;
      }
    }
    if (data.year !== void 0) {
      let data0 = data.year;
      if (!(typeof data0 == "number" && (!(data0 % 1) && !isNaN(data0)) && isFinite(data0))) {
        const err5 = { instancePath: instancePath + "/year", schemaPath: "#/properties/year/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err5];
        } else {
          vErrors.push(err5);
        }
        errors++;
      }
      if (typeof data0 == "number" && isFinite(data0)) {
        if (data0 > 2200 || isNaN(data0)) {
          const err6 = { instancePath: instancePath + "/year", schemaPath: "#/properties/year/maximum", keyword: "maximum", params: { comparison: "<=", limit: 2200 }, message: "must be <= 2200" };
          if (vErrors === null) {
            vErrors = [err6];
          } else {
            vErrors.push(err6);
          }
          errors++;
        }
        if (data0 < 1900 || isNaN(data0)) {
          const err7 = { instancePath: instancePath + "/year", schemaPath: "#/properties/year/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1900 }, message: "must be >= 1900" };
          if (vErrors === null) {
            vErrors = [err7];
          } else {
            vErrors.push(err7);
          }
          errors++;
        }
      }
    }
    if (data.month !== void 0) {
      let data1 = data.month;
      if (!(typeof data1 == "number" && (!(data1 % 1) && !isNaN(data1)) && isFinite(data1))) {
        const err8 = { instancePath: instancePath + "/month", schemaPath: "#/properties/month/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err8];
        } else {
          vErrors.push(err8);
        }
        errors++;
      }
      if (typeof data1 == "number" && isFinite(data1)) {
        if (data1 > 12 || isNaN(data1)) {
          const err9 = { instancePath: instancePath + "/month", schemaPath: "#/properties/month/maximum", keyword: "maximum", params: { comparison: "<=", limit: 12 }, message: "must be <= 12" };
          if (vErrors === null) {
            vErrors = [err9];
          } else {
            vErrors.push(err9);
          }
          errors++;
        }
        if (data1 < 1 || isNaN(data1)) {
          const err10 = { instancePath: instancePath + "/month", schemaPath: "#/properties/month/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
          if (vErrors === null) {
            vErrors = [err10];
          } else {
            vErrors.push(err10);
          }
          errors++;
        }
      }
    }
    if (data.day !== void 0) {
      let data2 = data.day;
      if (!(typeof data2 == "number" && (!(data2 % 1) && !isNaN(data2)) && isFinite(data2))) {
        const err11 = { instancePath: instancePath + "/day", schemaPath: "#/properties/day/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err11];
        } else {
          vErrors.push(err11);
        }
        errors++;
      }
      if (typeof data2 == "number" && isFinite(data2)) {
        if (data2 > 31 || isNaN(data2)) {
          const err12 = { instancePath: instancePath + "/day", schemaPath: "#/properties/day/maximum", keyword: "maximum", params: { comparison: "<=", limit: 31 }, message: "must be <= 31" };
          if (vErrors === null) {
            vErrors = [err12];
          } else {
            vErrors.push(err12);
          }
          errors++;
        }
        if (data2 < 1 || isNaN(data2)) {
          const err13 = { instancePath: instancePath + "/day", schemaPath: "#/properties/day/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
          if (vErrors === null) {
            vErrors = [err13];
          } else {
            vErrors.push(err13);
          }
          errors++;
        }
      }
    }
  } else {
    const err14 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err14];
    } else {
      vErrors.push(err14);
    }
    errors++;
  }
  validate66.errors = vErrors;
  return errors === 0;
}
validate66.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
function validate65(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  ;
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate65.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.basics === void 0) {
      const err0 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "basics" }, message: "must have required property 'basics'" };
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
    if (data.work === void 0) {
      const err1 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "work" }, message: "must have required property 'work'" };
      if (vErrors === null) {
        vErrors = [err1];
      } else {
        vErrors.push(err1);
      }
      errors++;
    }
    if (data.projects === void 0) {
      const err2 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "projects" }, message: "must have required property 'projects'" };
      if (vErrors === null) {
        vErrors = [err2];
      } else {
        vErrors.push(err2);
      }
      errors++;
    }
    if (data.education === void 0) {
      const err3 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "education" }, message: "must have required property 'education'" };
      if (vErrors === null) {
        vErrors = [err3];
      } else {
        vErrors.push(err3);
      }
      errors++;
    }
    if (data.skills === void 0) {
      const err4 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "skills" }, message: "must have required property 'skills'" };
      if (vErrors === null) {
        vErrors = [err4];
      } else {
        vErrors.push(err4);
      }
      errors++;
    }
    for (const key0 in data) {
      if (!func10.call(schema25.properties, key0)) {
        const err5 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err5];
        } else {
          vErrors.push(err5);
        }
        errors++;
      }
    }
    if (data.basics !== void 0) {
      let data0 = data.basics;
      if (data0 && typeof data0 == "object" && !Array.isArray(data0)) {
        if (data0.fullName === void 0) {
          const err6 = { instancePath: instancePath + "/basics", schemaPath: "#/properties/basics/required", keyword: "required", params: { missingProperty: "fullName" }, message: "must have required property 'fullName'" };
          if (vErrors === null) {
            vErrors = [err6];
          } else {
            vErrors.push(err6);
          }
          errors++;
        }
        if (data0.summary === void 0) {
          const err7 = { instancePath: instancePath + "/basics", schemaPath: "#/properties/basics/required", keyword: "required", params: { missingProperty: "summary" }, message: "must have required property 'summary'" };
          if (vErrors === null) {
            vErrors = [err7];
          } else {
            vErrors.push(err7);
          }
          errors++;
        }
        for (const key1 in data0) {
          if (!(key1 === "fullName" || key1 === "headline" || key1 === "email" || key1 === "phone" || key1 === "location" || key1 === "summary" || key1 === "links")) {
            const err8 = { instancePath: instancePath + "/basics", schemaPath: "#/properties/basics/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key1 }, message: "must NOT have additional properties" };
            if (vErrors === null) {
              vErrors = [err8];
            } else {
              vErrors.push(err8);
            }
            errors++;
          }
        }
        if (data0.fullName !== void 0) {
          let data1 = data0.fullName;
          if (typeof data1 === "string") {
            if (func1(data1) > 200) {
              const err9 = { instancePath: instancePath + "/basics/fullName", schemaPath: "#/properties/basics/properties/fullName/maxLength", keyword: "maxLength", params: { limit: 200 }, message: "must NOT have more than 200 characters" };
              if (vErrors === null) {
                vErrors = [err9];
              } else {
                vErrors.push(err9);
              }
              errors++;
            }
            if (func1(data1) < 1) {
              const err10 = { instancePath: instancePath + "/basics/fullName", schemaPath: "#/properties/basics/properties/fullName/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
              if (vErrors === null) {
                vErrors = [err10];
              } else {
                vErrors.push(err10);
              }
              errors++;
            }
          } else {
            const err11 = { instancePath: instancePath + "/basics/fullName", schemaPath: "#/properties/basics/properties/fullName/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err11];
            } else {
              vErrors.push(err11);
            }
            errors++;
          }
        }
        if (data0.headline !== void 0) {
          let data2 = data0.headline;
          if (typeof data2 === "string") {
            if (func1(data2) > 300) {
              const err12 = { instancePath: instancePath + "/basics/headline", schemaPath: "#/properties/basics/properties/headline/maxLength", keyword: "maxLength", params: { limit: 300 }, message: "must NOT have more than 300 characters" };
              if (vErrors === null) {
                vErrors = [err12];
              } else {
                vErrors.push(err12);
              }
              errors++;
            }
            if (func1(data2) < 0) {
              const err13 = { instancePath: instancePath + "/basics/headline", schemaPath: "#/properties/basics/properties/headline/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
              if (vErrors === null) {
                vErrors = [err13];
              } else {
                vErrors.push(err13);
              }
              errors++;
            }
          } else {
            const err14 = { instancePath: instancePath + "/basics/headline", schemaPath: "#/properties/basics/properties/headline/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err14];
            } else {
              vErrors.push(err14);
            }
            errors++;
          }
        }
        if (data0.email !== void 0) {
          let data3 = data0.email;
          const _errs12 = errors;
          let valid2 = false;
          const _errs13 = errors;
          if (typeof data3 === "string") {
            if (!formats4.test(data3)) {
              const err15 = { instancePath: instancePath + "/basics/email", schemaPath: "#/properties/basics/properties/email/anyOf/0/format", keyword: "format", params: { format: "email" }, message: 'must match format "email"' };
              if (vErrors === null) {
                vErrors = [err15];
              } else {
                vErrors.push(err15);
              }
              errors++;
            }
          } else {
            const err16 = { instancePath: instancePath + "/basics/email", schemaPath: "#/properties/basics/properties/email/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err16];
            } else {
              vErrors.push(err16);
            }
            errors++;
          }
          var _valid0 = _errs13 === errors;
          valid2 = valid2 || _valid0;
          const _errs15 = errors;
          if (data3 !== null) {
            const err17 = { instancePath: instancePath + "/basics/email", schemaPath: "#/properties/basics/properties/email/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
            if (vErrors === null) {
              vErrors = [err17];
            } else {
              vErrors.push(err17);
            }
            errors++;
          }
          var _valid0 = _errs15 === errors;
          valid2 = valid2 || _valid0;
          if (!valid2) {
            const err18 = { instancePath: instancePath + "/basics/email", schemaPath: "#/properties/basics/properties/email/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
            if (vErrors === null) {
              vErrors = [err18];
            } else {
              vErrors.push(err18);
            }
            errors++;
          } else {
            errors = _errs12;
            if (vErrors !== null) {
              if (_errs12) {
                vErrors.length = _errs12;
              } else {
                vErrors = null;
              }
            }
          }
        }
        if (data0.phone !== void 0) {
          let data4 = data0.phone;
          const _errs18 = errors;
          let valid3 = false;
          const _errs19 = errors;
          if (typeof data4 === "string") {
            if (func1(data4) > 80) {
              const err19 = { instancePath: instancePath + "/basics/phone", schemaPath: "#/properties/basics/properties/phone/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 80 }, message: "must NOT have more than 80 characters" };
              if (vErrors === null) {
                vErrors = [err19];
              } else {
                vErrors.push(err19);
              }
              errors++;
            }
            if (func1(data4) < 0) {
              const err20 = { instancePath: instancePath + "/basics/phone", schemaPath: "#/properties/basics/properties/phone/anyOf/0/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
              if (vErrors === null) {
                vErrors = [err20];
              } else {
                vErrors.push(err20);
              }
              errors++;
            }
          } else {
            const err21 = { instancePath: instancePath + "/basics/phone", schemaPath: "#/properties/basics/properties/phone/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err21];
            } else {
              vErrors.push(err21);
            }
            errors++;
          }
          var _valid1 = _errs19 === errors;
          valid3 = valid3 || _valid1;
          const _errs21 = errors;
          if (data4 !== null) {
            const err22 = { instancePath: instancePath + "/basics/phone", schemaPath: "#/properties/basics/properties/phone/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
            if (vErrors === null) {
              vErrors = [err22];
            } else {
              vErrors.push(err22);
            }
            errors++;
          }
          var _valid1 = _errs21 === errors;
          valid3 = valid3 || _valid1;
          if (!valid3) {
            const err23 = { instancePath: instancePath + "/basics/phone", schemaPath: "#/properties/basics/properties/phone/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
            if (vErrors === null) {
              vErrors = [err23];
            } else {
              vErrors.push(err23);
            }
            errors++;
          } else {
            errors = _errs18;
            if (vErrors !== null) {
              if (_errs18) {
                vErrors.length = _errs18;
              } else {
                vErrors = null;
              }
            }
          }
        }
        if (data0.location !== void 0) {
          let data5 = data0.location;
          const _errs24 = errors;
          let valid4 = false;
          const _errs25 = errors;
          if (typeof data5 === "string") {
            if (func1(data5) > 200) {
              const err24 = { instancePath: instancePath + "/basics/location", schemaPath: "#/properties/basics/properties/location/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 200 }, message: "must NOT have more than 200 characters" };
              if (vErrors === null) {
                vErrors = [err24];
              } else {
                vErrors.push(err24);
              }
              errors++;
            }
            if (func1(data5) < 0) {
              const err25 = { instancePath: instancePath + "/basics/location", schemaPath: "#/properties/basics/properties/location/anyOf/0/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
              if (vErrors === null) {
                vErrors = [err25];
              } else {
                vErrors.push(err25);
              }
              errors++;
            }
          } else {
            const err26 = { instancePath: instancePath + "/basics/location", schemaPath: "#/properties/basics/properties/location/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err26];
            } else {
              vErrors.push(err26);
            }
            errors++;
          }
          var _valid2 = _errs25 === errors;
          valid4 = valid4 || _valid2;
          const _errs27 = errors;
          if (data5 !== null) {
            const err27 = { instancePath: instancePath + "/basics/location", schemaPath: "#/properties/basics/properties/location/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
            if (vErrors === null) {
              vErrors = [err27];
            } else {
              vErrors.push(err27);
            }
            errors++;
          }
          var _valid2 = _errs27 === errors;
          valid4 = valid4 || _valid2;
          if (!valid4) {
            const err28 = { instancePath: instancePath + "/basics/location", schemaPath: "#/properties/basics/properties/location/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
            if (vErrors === null) {
              vErrors = [err28];
            } else {
              vErrors.push(err28);
            }
            errors++;
          } else {
            errors = _errs24;
            if (vErrors !== null) {
              if (_errs24) {
                vErrors.length = _errs24;
              } else {
                vErrors = null;
              }
            }
          }
        }
        if (data0.summary !== void 0) {
          let data6 = data0.summary;
          if (typeof data6 === "string") {
            if (func1(data6) > 6e3) {
              const err29 = { instancePath: instancePath + "/basics/summary", schemaPath: "#/properties/basics/properties/summary/maxLength", keyword: "maxLength", params: { limit: 6e3 }, message: "must NOT have more than 6000 characters" };
              if (vErrors === null) {
                vErrors = [err29];
              } else {
                vErrors.push(err29);
              }
              errors++;
            }
            if (func1(data6) < 0) {
              const err30 = { instancePath: instancePath + "/basics/summary", schemaPath: "#/properties/basics/properties/summary/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
              if (vErrors === null) {
                vErrors = [err30];
              } else {
                vErrors.push(err30);
              }
              errors++;
            }
          } else {
            const err31 = { instancePath: instancePath + "/basics/summary", schemaPath: "#/properties/basics/properties/summary/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err31];
            } else {
              vErrors.push(err31);
            }
            errors++;
          }
        }
        if (data0.links !== void 0) {
          let data7 = data0.links;
          if (Array.isArray(data7)) {
            if (data7.length > 30) {
              const err32 = { instancePath: instancePath + "/basics/links", schemaPath: "#/properties/basics/properties/links/maxItems", keyword: "maxItems", params: { limit: 30 }, message: "must NOT have more than 30 items" };
              if (vErrors === null) {
                vErrors = [err32];
              } else {
                vErrors.push(err32);
              }
              errors++;
            }
            if (data7.length < 0) {
              const err33 = { instancePath: instancePath + "/basics/links", schemaPath: "#/properties/basics/properties/links/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
              if (vErrors === null) {
                vErrors = [err33];
              } else {
                vErrors.push(err33);
              }
              errors++;
            }
            const len0 = data7.length;
            for (let i0 = 0; i0 < len0; i0++) {
              let data8 = data7[i0];
              if (data8 && typeof data8 == "object" && !Array.isArray(data8)) {
                if (data8.label === void 0) {
                  const err34 = { instancePath: instancePath + "/basics/links/" + i0, schemaPath: "#/properties/basics/properties/links/items/required", keyword: "required", params: { missingProperty: "label" }, message: "must have required property 'label'" };
                  if (vErrors === null) {
                    vErrors = [err34];
                  } else {
                    vErrors.push(err34);
                  }
                  errors++;
                }
                if (data8.url === void 0) {
                  const err35 = { instancePath: instancePath + "/basics/links/" + i0, schemaPath: "#/properties/basics/properties/links/items/required", keyword: "required", params: { missingProperty: "url" }, message: "must have required property 'url'" };
                  if (vErrors === null) {
                    vErrors = [err35];
                  } else {
                    vErrors.push(err35);
                  }
                  errors++;
                }
                for (const key2 in data8) {
                  if (!(key2 === "label" || key2 === "url")) {
                    const err36 = { instancePath: instancePath + "/basics/links/" + i0, schemaPath: "#/properties/basics/properties/links/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key2 }, message: "must NOT have additional properties" };
                    if (vErrors === null) {
                      vErrors = [err36];
                    } else {
                      vErrors.push(err36);
                    }
                    errors++;
                  }
                }
                if (data8.label !== void 0) {
                  let data9 = data8.label;
                  if (typeof data9 === "string") {
                    if (func1(data9) > 80) {
                      const err37 = { instancePath: instancePath + "/basics/links/" + i0 + "/label", schemaPath: "#/properties/basics/properties/links/items/properties/label/maxLength", keyword: "maxLength", params: { limit: 80 }, message: "must NOT have more than 80 characters" };
                      if (vErrors === null) {
                        vErrors = [err37];
                      } else {
                        vErrors.push(err37);
                      }
                      errors++;
                    }
                    if (func1(data9) < 1) {
                      const err38 = { instancePath: instancePath + "/basics/links/" + i0 + "/label", schemaPath: "#/properties/basics/properties/links/items/properties/label/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                      if (vErrors === null) {
                        vErrors = [err38];
                      } else {
                        vErrors.push(err38);
                      }
                      errors++;
                    }
                  } else {
                    const err39 = { instancePath: instancePath + "/basics/links/" + i0 + "/label", schemaPath: "#/properties/basics/properties/links/items/properties/label/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err39];
                    } else {
                      vErrors.push(err39);
                    }
                    errors++;
                  }
                }
                if (data8.url !== void 0) {
                  let data10 = data8.url;
                  if (typeof data10 === "string") {
                    if (!formats6(data10)) {
                      const err40 = { instancePath: instancePath + "/basics/links/" + i0 + "/url", schemaPath: "#/properties/basics/properties/links/items/properties/url/format", keyword: "format", params: { format: "uri" }, message: 'must match format "uri"' };
                      if (vErrors === null) {
                        vErrors = [err40];
                      } else {
                        vErrors.push(err40);
                      }
                      errors++;
                    }
                  } else {
                    const err41 = { instancePath: instancePath + "/basics/links/" + i0 + "/url", schemaPath: "#/properties/basics/properties/links/items/properties/url/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err41];
                    } else {
                      vErrors.push(err41);
                    }
                    errors++;
                  }
                }
              } else {
                const err42 = { instancePath: instancePath + "/basics/links/" + i0, schemaPath: "#/properties/basics/properties/links/items/type", keyword: "type", params: { type: "object" }, message: "must be object" };
                if (vErrors === null) {
                  vErrors = [err42];
                } else {
                  vErrors.push(err42);
                }
                errors++;
              }
            }
          } else {
            const err43 = { instancePath: instancePath + "/basics/links", schemaPath: "#/properties/basics/properties/links/type", keyword: "type", params: { type: "array" }, message: "must be array" };
            if (vErrors === null) {
              vErrors = [err43];
            } else {
              vErrors.push(err43);
            }
            errors++;
          }
        }
      } else {
        const err44 = { instancePath: instancePath + "/basics", schemaPath: "#/properties/basics/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err44];
        } else {
          vErrors.push(err44);
        }
        errors++;
      }
    }
    if (data.targetRoles !== void 0) {
      let data11 = data.targetRoles;
      if (Array.isArray(data11)) {
        if (data11.length > 20) {
          const err45 = { instancePath: instancePath + "/targetRoles", schemaPath: "#/properties/targetRoles/maxItems", keyword: "maxItems", params: { limit: 20 }, message: "must NOT have more than 20 items" };
          if (vErrors === null) {
            vErrors = [err45];
          } else {
            vErrors.push(err45);
          }
          errors++;
        }
        if (data11.length < 0) {
          const err46 = { instancePath: instancePath + "/targetRoles", schemaPath: "#/properties/targetRoles/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
          if (vErrors === null) {
            vErrors = [err46];
          } else {
            vErrors.push(err46);
          }
          errors++;
        }
        const len1 = data11.length;
        for (let i1 = 0; i1 < len1; i1++) {
          let data12 = data11[i1];
          if (typeof data12 === "string") {
            if (func1(data12) > 120) {
              const err47 = { instancePath: instancePath + "/targetRoles/" + i1, schemaPath: "#/properties/targetRoles/items/maxLength", keyword: "maxLength", params: { limit: 120 }, message: "must NOT have more than 120 characters" };
              if (vErrors === null) {
                vErrors = [err47];
              } else {
                vErrors.push(err47);
              }
              errors++;
            }
            if (func1(data12) < 1) {
              const err48 = { instancePath: instancePath + "/targetRoles/" + i1, schemaPath: "#/properties/targetRoles/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
              if (vErrors === null) {
                vErrors = [err48];
              } else {
                vErrors.push(err48);
              }
              errors++;
            }
          } else {
            const err49 = { instancePath: instancePath + "/targetRoles/" + i1, schemaPath: "#/properties/targetRoles/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err49];
            } else {
              vErrors.push(err49);
            }
            errors++;
          }
        }
      } else {
        const err50 = { instancePath: instancePath + "/targetRoles", schemaPath: "#/properties/targetRoles/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err50];
        } else {
          vErrors.push(err50);
        }
        errors++;
      }
    }
    if (data.work !== void 0) {
      let data13 = data.work;
      if (Array.isArray(data13)) {
        if (data13.length > 100) {
          const err51 = { instancePath: instancePath + "/work", schemaPath: "#/properties/work/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
          if (vErrors === null) {
            vErrors = [err51];
          } else {
            vErrors.push(err51);
          }
          errors++;
        }
        if (data13.length < 0) {
          const err52 = { instancePath: instancePath + "/work", schemaPath: "#/properties/work/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
          if (vErrors === null) {
            vErrors = [err52];
          } else {
            vErrors.push(err52);
          }
          errors++;
        }
        const len2 = data13.length;
        for (let i2 = 0; i2 < len2; i2++) {
          let data14 = data13[i2];
          if (data14 && typeof data14 == "object" && !Array.isArray(data14)) {
            if (data14.itemId === void 0) {
              const err53 = { instancePath: instancePath + "/work/" + i2, schemaPath: "#/properties/work/items/required", keyword: "required", params: { missingProperty: "itemId" }, message: "must have required property 'itemId'" };
              if (vErrors === null) {
                vErrors = [err53];
              } else {
                vErrors.push(err53);
              }
              errors++;
            }
            if (data14.title === void 0) {
              const err54 = { instancePath: instancePath + "/work/" + i2, schemaPath: "#/properties/work/items/required", keyword: "required", params: { missingProperty: "title" }, message: "must have required property 'title'" };
              if (vErrors === null) {
                vErrors = [err54];
              } else {
                vErrors.push(err54);
              }
              errors++;
            }
            if (data14.bullets === void 0) {
              const err55 = { instancePath: instancePath + "/work/" + i2, schemaPath: "#/properties/work/items/required", keyword: "required", params: { missingProperty: "bullets" }, message: "must have required property 'bullets'" };
              if (vErrors === null) {
                vErrors = [err55];
              } else {
                vErrors.push(err55);
              }
              errors++;
            }
            for (const key3 in data14) {
              if (!func10.call(schema25.properties.work.items.properties, key3)) {
                const err56 = { instancePath: instancePath + "/work/" + i2, schemaPath: "#/properties/work/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key3 }, message: "must NOT have additional properties" };
                if (vErrors === null) {
                  vErrors = [err56];
                } else {
                  vErrors.push(err56);
                }
                errors++;
              }
            }
            if (data14.itemId !== void 0) {
              let data15 = data14.itemId;
              if (typeof data15 === "string") {
                if (!pattern3.test(data15)) {
                  const err57 = { instancePath: instancePath + "/work/" + i2 + "/itemId", schemaPath: "#/properties/work/items/properties/itemId/pattern", keyword: "pattern", params: { pattern: "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, message: 'must match pattern "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$"' };
                  if (vErrors === null) {
                    vErrors = [err57];
                  } else {
                    vErrors.push(err57);
                  }
                  errors++;
                }
                if (!formats0.test(data15)) {
                  const err58 = { instancePath: instancePath + "/work/" + i2 + "/itemId", schemaPath: "#/properties/work/items/properties/itemId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
                  if (vErrors === null) {
                    vErrors = [err58];
                  } else {
                    vErrors.push(err58);
                  }
                  errors++;
                }
              } else {
                const err59 = { instancePath: instancePath + "/work/" + i2 + "/itemId", schemaPath: "#/properties/work/items/properties/itemId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err59];
                } else {
                  vErrors.push(err59);
                }
                errors++;
              }
            }
            if (data14.title !== void 0) {
              let data16 = data14.title;
              if (typeof data16 === "string") {
                if (func1(data16) > 300) {
                  const err60 = { instancePath: instancePath + "/work/" + i2 + "/title", schemaPath: "#/properties/work/items/properties/title/maxLength", keyword: "maxLength", params: { limit: 300 }, message: "must NOT have more than 300 characters" };
                  if (vErrors === null) {
                    vErrors = [err60];
                  } else {
                    vErrors.push(err60);
                  }
                  errors++;
                }
                if (func1(data16) < 0) {
                  const err61 = { instancePath: instancePath + "/work/" + i2 + "/title", schemaPath: "#/properties/work/items/properties/title/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                  if (vErrors === null) {
                    vErrors = [err61];
                  } else {
                    vErrors.push(err61);
                  }
                  errors++;
                }
              } else {
                const err62 = { instancePath: instancePath + "/work/" + i2 + "/title", schemaPath: "#/properties/work/items/properties/title/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err62];
                } else {
                  vErrors.push(err62);
                }
                errors++;
              }
            }
            if (data14.subtitle !== void 0) {
              let data17 = data14.subtitle;
              if (typeof data17 === "string") {
                if (func1(data17) > 300) {
                  const err63 = { instancePath: instancePath + "/work/" + i2 + "/subtitle", schemaPath: "#/properties/work/items/properties/subtitle/maxLength", keyword: "maxLength", params: { limit: 300 }, message: "must NOT have more than 300 characters" };
                  if (vErrors === null) {
                    vErrors = [err63];
                  } else {
                    vErrors.push(err63);
                  }
                  errors++;
                }
                if (func1(data17) < 0) {
                  const err64 = { instancePath: instancePath + "/work/" + i2 + "/subtitle", schemaPath: "#/properties/work/items/properties/subtitle/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                  if (vErrors === null) {
                    vErrors = [err64];
                  } else {
                    vErrors.push(err64);
                  }
                  errors++;
                }
              } else {
                const err65 = { instancePath: instancePath + "/work/" + i2 + "/subtitle", schemaPath: "#/properties/work/items/properties/subtitle/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err65];
                } else {
                  vErrors.push(err65);
                }
                errors++;
              }
            }
            if (data14.startDate !== void 0) {
              let data18 = data14.startDate;
              const _errs56 = errors;
              let valid13 = false;
              const _errs57 = errors;
              if (!validate66(data18, { instancePath: instancePath + "/work/" + i2 + "/startDate", parentData: data14, parentDataProperty: "startDate", rootData, dynamicAnchors })) {
                vErrors = vErrors === null ? validate66.errors : vErrors.concat(validate66.errors);
                errors = vErrors.length;
              }
              var _valid3 = _errs57 === errors;
              valid13 = valid13 || _valid3;
              const _errs58 = errors;
              if (data18 !== null) {
                const err66 = { instancePath: instancePath + "/work/" + i2 + "/startDate", schemaPath: "#/properties/work/items/properties/startDate/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                if (vErrors === null) {
                  vErrors = [err66];
                } else {
                  vErrors.push(err66);
                }
                errors++;
              }
              var _valid3 = _errs58 === errors;
              valid13 = valid13 || _valid3;
              if (!valid13) {
                const err67 = { instancePath: instancePath + "/work/" + i2 + "/startDate", schemaPath: "#/properties/work/items/properties/startDate/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                if (vErrors === null) {
                  vErrors = [err67];
                } else {
                  vErrors.push(err67);
                }
                errors++;
              } else {
                errors = _errs56;
                if (vErrors !== null) {
                  if (_errs56) {
                    vErrors.length = _errs56;
                  } else {
                    vErrors = null;
                  }
                }
              }
            }
            if (data14.endDate !== void 0) {
              let data19 = data14.endDate;
              const _errs61 = errors;
              let valid14 = false;
              const _errs62 = errors;
              if (!validate66(data19, { instancePath: instancePath + "/work/" + i2 + "/endDate", parentData: data14, parentDataProperty: "endDate", rootData, dynamicAnchors })) {
                vErrors = vErrors === null ? validate66.errors : vErrors.concat(validate66.errors);
                errors = vErrors.length;
              }
              var _valid4 = _errs62 === errors;
              valid14 = valid14 || _valid4;
              const _errs63 = errors;
              if (data19 !== null) {
                const err68 = { instancePath: instancePath + "/work/" + i2 + "/endDate", schemaPath: "#/properties/work/items/properties/endDate/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                if (vErrors === null) {
                  vErrors = [err68];
                } else {
                  vErrors.push(err68);
                }
                errors++;
              }
              var _valid4 = _errs63 === errors;
              valid14 = valid14 || _valid4;
              if (!valid14) {
                const err69 = { instancePath: instancePath + "/work/" + i2 + "/endDate", schemaPath: "#/properties/work/items/properties/endDate/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                if (vErrors === null) {
                  vErrors = [err69];
                } else {
                  vErrors.push(err69);
                }
                errors++;
              } else {
                errors = _errs61;
                if (vErrors !== null) {
                  if (_errs61) {
                    vErrors.length = _errs61;
                  } else {
                    vErrors = null;
                  }
                }
              }
            }
            if (data14.current !== void 0) {
              if (typeof data14.current !== "boolean") {
                const err70 = { instancePath: instancePath + "/work/" + i2 + "/current", schemaPath: "#/properties/work/items/properties/current/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
                if (vErrors === null) {
                  vErrors = [err70];
                } else {
                  vErrors.push(err70);
                }
                errors++;
              }
            }
            if (data14.bullets !== void 0) {
              let data21 = data14.bullets;
              if (Array.isArray(data21)) {
                if (data21.length > 100) {
                  const err71 = { instancePath: instancePath + "/work/" + i2 + "/bullets", schemaPath: "#/properties/work/items/properties/bullets/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
                  if (vErrors === null) {
                    vErrors = [err71];
                  } else {
                    vErrors.push(err71);
                  }
                  errors++;
                }
                if (data21.length < 0) {
                  const err72 = { instancePath: instancePath + "/work/" + i2 + "/bullets", schemaPath: "#/properties/work/items/properties/bullets/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
                  if (vErrors === null) {
                    vErrors = [err72];
                  } else {
                    vErrors.push(err72);
                  }
                  errors++;
                }
                const len3 = data21.length;
                for (let i3 = 0; i3 < len3; i3++) {
                  let data22 = data21[i3];
                  if (typeof data22 === "string") {
                    if (func1(data22) > 4e3) {
                      const err73 = { instancePath: instancePath + "/work/" + i2 + "/bullets/" + i3, schemaPath: "#/properties/work/items/properties/bullets/items/maxLength", keyword: "maxLength", params: { limit: 4e3 }, message: "must NOT have more than 4000 characters" };
                      if (vErrors === null) {
                        vErrors = [err73];
                      } else {
                        vErrors.push(err73);
                      }
                      errors++;
                    }
                    if (func1(data22) < 1) {
                      const err74 = { instancePath: instancePath + "/work/" + i2 + "/bullets/" + i3, schemaPath: "#/properties/work/items/properties/bullets/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                      if (vErrors === null) {
                        vErrors = [err74];
                      } else {
                        vErrors.push(err74);
                      }
                      errors++;
                    }
                  } else {
                    const err75 = { instancePath: instancePath + "/work/" + i2 + "/bullets/" + i3, schemaPath: "#/properties/work/items/properties/bullets/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err75];
                    } else {
                      vErrors.push(err75);
                    }
                    errors++;
                  }
                }
              } else {
                const err76 = { instancePath: instancePath + "/work/" + i2 + "/bullets", schemaPath: "#/properties/work/items/properties/bullets/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                if (vErrors === null) {
                  vErrors = [err76];
                } else {
                  vErrors.push(err76);
                }
                errors++;
              }
            }
            if (data14.keywords !== void 0) {
              let data23 = data14.keywords;
              if (Array.isArray(data23)) {
                if (data23.length > 100) {
                  const err77 = { instancePath: instancePath + "/work/" + i2 + "/keywords", schemaPath: "#/properties/work/items/properties/keywords/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
                  if (vErrors === null) {
                    vErrors = [err77];
                  } else {
                    vErrors.push(err77);
                  }
                  errors++;
                }
                if (data23.length < 0) {
                  const err78 = { instancePath: instancePath + "/work/" + i2 + "/keywords", schemaPath: "#/properties/work/items/properties/keywords/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
                  if (vErrors === null) {
                    vErrors = [err78];
                  } else {
                    vErrors.push(err78);
                  }
                  errors++;
                }
                const len4 = data23.length;
                for (let i4 = 0; i4 < len4; i4++) {
                  let data24 = data23[i4];
                  if (typeof data24 === "string") {
                    if (func1(data24) > 100) {
                      const err79 = { instancePath: instancePath + "/work/" + i2 + "/keywords/" + i4, schemaPath: "#/properties/work/items/properties/keywords/items/maxLength", keyword: "maxLength", params: { limit: 100 }, message: "must NOT have more than 100 characters" };
                      if (vErrors === null) {
                        vErrors = [err79];
                      } else {
                        vErrors.push(err79);
                      }
                      errors++;
                    }
                    if (func1(data24) < 1) {
                      const err80 = { instancePath: instancePath + "/work/" + i2 + "/keywords/" + i4, schemaPath: "#/properties/work/items/properties/keywords/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                      if (vErrors === null) {
                        vErrors = [err80];
                      } else {
                        vErrors.push(err80);
                      }
                      errors++;
                    }
                  } else {
                    const err81 = { instancePath: instancePath + "/work/" + i2 + "/keywords/" + i4, schemaPath: "#/properties/work/items/properties/keywords/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err81];
                    } else {
                      vErrors.push(err81);
                    }
                    errors++;
                  }
                }
              } else {
                const err82 = { instancePath: instancePath + "/work/" + i2 + "/keywords", schemaPath: "#/properties/work/items/properties/keywords/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                if (vErrors === null) {
                  vErrors = [err82];
                } else {
                  vErrors.push(err82);
                }
                errors++;
              }
            }
            if (data14.details !== void 0) {
              let data25 = data14.details;
              if (data25 && typeof data25 == "object" && !Array.isArray(data25)) {
                if (Object.keys(data25).length > 64) {
                  const err83 = { instancePath: instancePath + "/work/" + i2 + "/details", schemaPath: "#/properties/work/items/properties/details/maxProperties", keyword: "maxProperties", params: { limit: 64 }, message: "must NOT have more than 64 properties" };
                  if (vErrors === null) {
                    vErrors = [err83];
                  } else {
                    vErrors.push(err83);
                  }
                  errors++;
                }
                for (const key4 in data25) {
                  const _errs78 = errors;
                  if (typeof key4 === "string") {
                    if (!pattern7.test(key4)) {
                      const err84 = { instancePath: instancePath + "/work/" + i2 + "/details", schemaPath: "#/properties/work/items/properties/details/propertyNames/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z][A-Za-z0-9_.-]{0,63}$" }, message: 'must match pattern "^[A-Za-z][A-Za-z0-9_.-]{0,63}$"', propertyName: key4 };
                      if (vErrors === null) {
                        vErrors = [err84];
                      } else {
                        vErrors.push(err84);
                      }
                      errors++;
                    }
                  }
                  var valid19 = _errs78 === errors;
                  if (!valid19) {
                    const err85 = { instancePath: instancePath + "/work/" + i2 + "/details", schemaPath: "#/properties/work/items/properties/details/propertyNames", keyword: "propertyNames", params: { propertyName: key4 }, message: "property name must be valid" };
                    if (vErrors === null) {
                      vErrors = [err85];
                    } else {
                      vErrors.push(err85);
                    }
                    errors++;
                  }
                }
                for (const key5 in data25) {
                  let data26 = data25[key5];
                  const _errs81 = errors;
                  let valid21 = false;
                  const _errs82 = errors;
                  if (typeof data26 === "string") {
                    if (func1(data26) > 2e3) {
                      const err86 = { instancePath: instancePath + "/work/" + i2 + "/details/" + key5.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/work/items/properties/details/additionalProperties/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 2e3 }, message: "must NOT have more than 2000 characters" };
                      if (vErrors === null) {
                        vErrors = [err86];
                      } else {
                        vErrors.push(err86);
                      }
                      errors++;
                    }
                    if (func1(data26) < 0) {
                      const err87 = { instancePath: instancePath + "/work/" + i2 + "/details/" + key5.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/work/items/properties/details/additionalProperties/anyOf/0/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                      if (vErrors === null) {
                        vErrors = [err87];
                      } else {
                        vErrors.push(err87);
                      }
                      errors++;
                    }
                  } else {
                    const err88 = { instancePath: instancePath + "/work/" + i2 + "/details/" + key5.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/work/items/properties/details/additionalProperties/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err88];
                    } else {
                      vErrors.push(err88);
                    }
                    errors++;
                  }
                  var _valid5 = _errs82 === errors;
                  valid21 = valid21 || _valid5;
                  const _errs84 = errors;
                  if (!(typeof data26 == "number" && isFinite(data26))) {
                    const err89 = { instancePath: instancePath + "/work/" + i2 + "/details/" + key5.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/work/items/properties/details/additionalProperties/anyOf/1/type", keyword: "type", params: { type: "number" }, message: "must be number" };
                    if (vErrors === null) {
                      vErrors = [err89];
                    } else {
                      vErrors.push(err89);
                    }
                    errors++;
                  }
                  var _valid5 = _errs84 === errors;
                  valid21 = valid21 || _valid5;
                  const _errs86 = errors;
                  if (typeof data26 !== "boolean") {
                    const err90 = { instancePath: instancePath + "/work/" + i2 + "/details/" + key5.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/work/items/properties/details/additionalProperties/anyOf/2/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
                    if (vErrors === null) {
                      vErrors = [err90];
                    } else {
                      vErrors.push(err90);
                    }
                    errors++;
                  }
                  var _valid5 = _errs86 === errors;
                  valid21 = valid21 || _valid5;
                  const _errs88 = errors;
                  if (data26 !== null) {
                    const err91 = { instancePath: instancePath + "/work/" + i2 + "/details/" + key5.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/work/items/properties/details/additionalProperties/anyOf/3/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                    if (vErrors === null) {
                      vErrors = [err91];
                    } else {
                      vErrors.push(err91);
                    }
                    errors++;
                  }
                  var _valid5 = _errs88 === errors;
                  valid21 = valid21 || _valid5;
                  if (!valid21) {
                    const err92 = { instancePath: instancePath + "/work/" + i2 + "/details/" + key5.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/work/items/properties/details/additionalProperties/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                    if (vErrors === null) {
                      vErrors = [err92];
                    } else {
                      vErrors.push(err92);
                    }
                    errors++;
                  } else {
                    errors = _errs81;
                    if (vErrors !== null) {
                      if (_errs81) {
                        vErrors.length = _errs81;
                      } else {
                        vErrors = null;
                      }
                    }
                  }
                }
              } else {
                const err93 = { instancePath: instancePath + "/work/" + i2 + "/details", schemaPath: "#/properties/work/items/properties/details/type", keyword: "type", params: { type: "object" }, message: "must be object" };
                if (vErrors === null) {
                  vErrors = [err93];
                } else {
                  vErrors.push(err93);
                }
                errors++;
              }
            }
          } else {
            const err94 = { instancePath: instancePath + "/work/" + i2, schemaPath: "#/properties/work/items/type", keyword: "type", params: { type: "object" }, message: "must be object" };
            if (vErrors === null) {
              vErrors = [err94];
            } else {
              vErrors.push(err94);
            }
            errors++;
          }
        }
      } else {
        const err95 = { instancePath: instancePath + "/work", schemaPath: "#/properties/work/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err95];
        } else {
          vErrors.push(err95);
        }
        errors++;
      }
    }
    if (data.projects !== void 0) {
      let data27 = data.projects;
      if (Array.isArray(data27)) {
        if (data27.length > 100) {
          const err96 = { instancePath: instancePath + "/projects", schemaPath: "#/properties/projects/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
          if (vErrors === null) {
            vErrors = [err96];
          } else {
            vErrors.push(err96);
          }
          errors++;
        }
        if (data27.length < 0) {
          const err97 = { instancePath: instancePath + "/projects", schemaPath: "#/properties/projects/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
          if (vErrors === null) {
            vErrors = [err97];
          } else {
            vErrors.push(err97);
          }
          errors++;
        }
        const len5 = data27.length;
        for (let i5 = 0; i5 < len5; i5++) {
          let data28 = data27[i5];
          if (data28 && typeof data28 == "object" && !Array.isArray(data28)) {
            if (data28.itemId === void 0) {
              const err98 = { instancePath: instancePath + "/projects/" + i5, schemaPath: "#/properties/projects/items/required", keyword: "required", params: { missingProperty: "itemId" }, message: "must have required property 'itemId'" };
              if (vErrors === null) {
                vErrors = [err98];
              } else {
                vErrors.push(err98);
              }
              errors++;
            }
            if (data28.title === void 0) {
              const err99 = { instancePath: instancePath + "/projects/" + i5, schemaPath: "#/properties/projects/items/required", keyword: "required", params: { missingProperty: "title" }, message: "must have required property 'title'" };
              if (vErrors === null) {
                vErrors = [err99];
              } else {
                vErrors.push(err99);
              }
              errors++;
            }
            if (data28.bullets === void 0) {
              const err100 = { instancePath: instancePath + "/projects/" + i5, schemaPath: "#/properties/projects/items/required", keyword: "required", params: { missingProperty: "bullets" }, message: "must have required property 'bullets'" };
              if (vErrors === null) {
                vErrors = [err100];
              } else {
                vErrors.push(err100);
              }
              errors++;
            }
            for (const key6 in data28) {
              if (!func10.call(schema25.properties.projects.items.properties, key6)) {
                const err101 = { instancePath: instancePath + "/projects/" + i5, schemaPath: "#/properties/projects/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key6 }, message: "must NOT have additional properties" };
                if (vErrors === null) {
                  vErrors = [err101];
                } else {
                  vErrors.push(err101);
                }
                errors++;
              }
            }
            if (data28.itemId !== void 0) {
              let data29 = data28.itemId;
              if (typeof data29 === "string") {
                if (!pattern3.test(data29)) {
                  const err102 = { instancePath: instancePath + "/projects/" + i5 + "/itemId", schemaPath: "#/properties/projects/items/properties/itemId/pattern", keyword: "pattern", params: { pattern: "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, message: 'must match pattern "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$"' };
                  if (vErrors === null) {
                    vErrors = [err102];
                  } else {
                    vErrors.push(err102);
                  }
                  errors++;
                }
                if (!formats0.test(data29)) {
                  const err103 = { instancePath: instancePath + "/projects/" + i5 + "/itemId", schemaPath: "#/properties/projects/items/properties/itemId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
                  if (vErrors === null) {
                    vErrors = [err103];
                  } else {
                    vErrors.push(err103);
                  }
                  errors++;
                }
              } else {
                const err104 = { instancePath: instancePath + "/projects/" + i5 + "/itemId", schemaPath: "#/properties/projects/items/properties/itemId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err104];
                } else {
                  vErrors.push(err104);
                }
                errors++;
              }
            }
            if (data28.title !== void 0) {
              let data30 = data28.title;
              if (typeof data30 === "string") {
                if (func1(data30) > 300) {
                  const err105 = { instancePath: instancePath + "/projects/" + i5 + "/title", schemaPath: "#/properties/projects/items/properties/title/maxLength", keyword: "maxLength", params: { limit: 300 }, message: "must NOT have more than 300 characters" };
                  if (vErrors === null) {
                    vErrors = [err105];
                  } else {
                    vErrors.push(err105);
                  }
                  errors++;
                }
                if (func1(data30) < 0) {
                  const err106 = { instancePath: instancePath + "/projects/" + i5 + "/title", schemaPath: "#/properties/projects/items/properties/title/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                  if (vErrors === null) {
                    vErrors = [err106];
                  } else {
                    vErrors.push(err106);
                  }
                  errors++;
                }
              } else {
                const err107 = { instancePath: instancePath + "/projects/" + i5 + "/title", schemaPath: "#/properties/projects/items/properties/title/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err107];
                } else {
                  vErrors.push(err107);
                }
                errors++;
              }
            }
            if (data28.subtitle !== void 0) {
              let data31 = data28.subtitle;
              if (typeof data31 === "string") {
                if (func1(data31) > 300) {
                  const err108 = { instancePath: instancePath + "/projects/" + i5 + "/subtitle", schemaPath: "#/properties/projects/items/properties/subtitle/maxLength", keyword: "maxLength", params: { limit: 300 }, message: "must NOT have more than 300 characters" };
                  if (vErrors === null) {
                    vErrors = [err108];
                  } else {
                    vErrors.push(err108);
                  }
                  errors++;
                }
                if (func1(data31) < 0) {
                  const err109 = { instancePath: instancePath + "/projects/" + i5 + "/subtitle", schemaPath: "#/properties/projects/items/properties/subtitle/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                  if (vErrors === null) {
                    vErrors = [err109];
                  } else {
                    vErrors.push(err109);
                  }
                  errors++;
                }
              } else {
                const err110 = { instancePath: instancePath + "/projects/" + i5 + "/subtitle", schemaPath: "#/properties/projects/items/properties/subtitle/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err110];
                } else {
                  vErrors.push(err110);
                }
                errors++;
              }
            }
            if (data28.startDate !== void 0) {
              let data32 = data28.startDate;
              const _errs102 = errors;
              let valid25 = false;
              const _errs103 = errors;
              if (!validate66(data32, { instancePath: instancePath + "/projects/" + i5 + "/startDate", parentData: data28, parentDataProperty: "startDate", rootData, dynamicAnchors })) {
                vErrors = vErrors === null ? validate66.errors : vErrors.concat(validate66.errors);
                errors = vErrors.length;
              }
              var _valid6 = _errs103 === errors;
              valid25 = valid25 || _valid6;
              const _errs104 = errors;
              if (data32 !== null) {
                const err111 = { instancePath: instancePath + "/projects/" + i5 + "/startDate", schemaPath: "#/properties/projects/items/properties/startDate/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                if (vErrors === null) {
                  vErrors = [err111];
                } else {
                  vErrors.push(err111);
                }
                errors++;
              }
              var _valid6 = _errs104 === errors;
              valid25 = valid25 || _valid6;
              if (!valid25) {
                const err112 = { instancePath: instancePath + "/projects/" + i5 + "/startDate", schemaPath: "#/properties/projects/items/properties/startDate/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                if (vErrors === null) {
                  vErrors = [err112];
                } else {
                  vErrors.push(err112);
                }
                errors++;
              } else {
                errors = _errs102;
                if (vErrors !== null) {
                  if (_errs102) {
                    vErrors.length = _errs102;
                  } else {
                    vErrors = null;
                  }
                }
              }
            }
            if (data28.endDate !== void 0) {
              let data33 = data28.endDate;
              const _errs107 = errors;
              let valid26 = false;
              const _errs108 = errors;
              if (!validate66(data33, { instancePath: instancePath + "/projects/" + i5 + "/endDate", parentData: data28, parentDataProperty: "endDate", rootData, dynamicAnchors })) {
                vErrors = vErrors === null ? validate66.errors : vErrors.concat(validate66.errors);
                errors = vErrors.length;
              }
              var _valid7 = _errs108 === errors;
              valid26 = valid26 || _valid7;
              const _errs109 = errors;
              if (data33 !== null) {
                const err113 = { instancePath: instancePath + "/projects/" + i5 + "/endDate", schemaPath: "#/properties/projects/items/properties/endDate/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                if (vErrors === null) {
                  vErrors = [err113];
                } else {
                  vErrors.push(err113);
                }
                errors++;
              }
              var _valid7 = _errs109 === errors;
              valid26 = valid26 || _valid7;
              if (!valid26) {
                const err114 = { instancePath: instancePath + "/projects/" + i5 + "/endDate", schemaPath: "#/properties/projects/items/properties/endDate/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                if (vErrors === null) {
                  vErrors = [err114];
                } else {
                  vErrors.push(err114);
                }
                errors++;
              } else {
                errors = _errs107;
                if (vErrors !== null) {
                  if (_errs107) {
                    vErrors.length = _errs107;
                  } else {
                    vErrors = null;
                  }
                }
              }
            }
            if (data28.current !== void 0) {
              if (typeof data28.current !== "boolean") {
                const err115 = { instancePath: instancePath + "/projects/" + i5 + "/current", schemaPath: "#/properties/projects/items/properties/current/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
                if (vErrors === null) {
                  vErrors = [err115];
                } else {
                  vErrors.push(err115);
                }
                errors++;
              }
            }
            if (data28.bullets !== void 0) {
              let data35 = data28.bullets;
              if (Array.isArray(data35)) {
                if (data35.length > 100) {
                  const err116 = { instancePath: instancePath + "/projects/" + i5 + "/bullets", schemaPath: "#/properties/projects/items/properties/bullets/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
                  if (vErrors === null) {
                    vErrors = [err116];
                  } else {
                    vErrors.push(err116);
                  }
                  errors++;
                }
                if (data35.length < 0) {
                  const err117 = { instancePath: instancePath + "/projects/" + i5 + "/bullets", schemaPath: "#/properties/projects/items/properties/bullets/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
                  if (vErrors === null) {
                    vErrors = [err117];
                  } else {
                    vErrors.push(err117);
                  }
                  errors++;
                }
                const len6 = data35.length;
                for (let i6 = 0; i6 < len6; i6++) {
                  let data36 = data35[i6];
                  if (typeof data36 === "string") {
                    if (func1(data36) > 4e3) {
                      const err118 = { instancePath: instancePath + "/projects/" + i5 + "/bullets/" + i6, schemaPath: "#/properties/projects/items/properties/bullets/items/maxLength", keyword: "maxLength", params: { limit: 4e3 }, message: "must NOT have more than 4000 characters" };
                      if (vErrors === null) {
                        vErrors = [err118];
                      } else {
                        vErrors.push(err118);
                      }
                      errors++;
                    }
                    if (func1(data36) < 1) {
                      const err119 = { instancePath: instancePath + "/projects/" + i5 + "/bullets/" + i6, schemaPath: "#/properties/projects/items/properties/bullets/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                      if (vErrors === null) {
                        vErrors = [err119];
                      } else {
                        vErrors.push(err119);
                      }
                      errors++;
                    }
                  } else {
                    const err120 = { instancePath: instancePath + "/projects/" + i5 + "/bullets/" + i6, schemaPath: "#/properties/projects/items/properties/bullets/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err120];
                    } else {
                      vErrors.push(err120);
                    }
                    errors++;
                  }
                }
              } else {
                const err121 = { instancePath: instancePath + "/projects/" + i5 + "/bullets", schemaPath: "#/properties/projects/items/properties/bullets/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                if (vErrors === null) {
                  vErrors = [err121];
                } else {
                  vErrors.push(err121);
                }
                errors++;
              }
            }
            if (data28.keywords !== void 0) {
              let data37 = data28.keywords;
              if (Array.isArray(data37)) {
                if (data37.length > 100) {
                  const err122 = { instancePath: instancePath + "/projects/" + i5 + "/keywords", schemaPath: "#/properties/projects/items/properties/keywords/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
                  if (vErrors === null) {
                    vErrors = [err122];
                  } else {
                    vErrors.push(err122);
                  }
                  errors++;
                }
                if (data37.length < 0) {
                  const err123 = { instancePath: instancePath + "/projects/" + i5 + "/keywords", schemaPath: "#/properties/projects/items/properties/keywords/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
                  if (vErrors === null) {
                    vErrors = [err123];
                  } else {
                    vErrors.push(err123);
                  }
                  errors++;
                }
                const len7 = data37.length;
                for (let i7 = 0; i7 < len7; i7++) {
                  let data38 = data37[i7];
                  if (typeof data38 === "string") {
                    if (func1(data38) > 100) {
                      const err124 = { instancePath: instancePath + "/projects/" + i5 + "/keywords/" + i7, schemaPath: "#/properties/projects/items/properties/keywords/items/maxLength", keyword: "maxLength", params: { limit: 100 }, message: "must NOT have more than 100 characters" };
                      if (vErrors === null) {
                        vErrors = [err124];
                      } else {
                        vErrors.push(err124);
                      }
                      errors++;
                    }
                    if (func1(data38) < 1) {
                      const err125 = { instancePath: instancePath + "/projects/" + i5 + "/keywords/" + i7, schemaPath: "#/properties/projects/items/properties/keywords/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                      if (vErrors === null) {
                        vErrors = [err125];
                      } else {
                        vErrors.push(err125);
                      }
                      errors++;
                    }
                  } else {
                    const err126 = { instancePath: instancePath + "/projects/" + i5 + "/keywords/" + i7, schemaPath: "#/properties/projects/items/properties/keywords/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err126];
                    } else {
                      vErrors.push(err126);
                    }
                    errors++;
                  }
                }
              } else {
                const err127 = { instancePath: instancePath + "/projects/" + i5 + "/keywords", schemaPath: "#/properties/projects/items/properties/keywords/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                if (vErrors === null) {
                  vErrors = [err127];
                } else {
                  vErrors.push(err127);
                }
                errors++;
              }
            }
            if (data28.details !== void 0) {
              let data39 = data28.details;
              if (data39 && typeof data39 == "object" && !Array.isArray(data39)) {
                if (Object.keys(data39).length > 64) {
                  const err128 = { instancePath: instancePath + "/projects/" + i5 + "/details", schemaPath: "#/properties/projects/items/properties/details/maxProperties", keyword: "maxProperties", params: { limit: 64 }, message: "must NOT have more than 64 properties" };
                  if (vErrors === null) {
                    vErrors = [err128];
                  } else {
                    vErrors.push(err128);
                  }
                  errors++;
                }
                for (const key7 in data39) {
                  const _errs124 = errors;
                  if (typeof key7 === "string") {
                    if (!pattern7.test(key7)) {
                      const err129 = { instancePath: instancePath + "/projects/" + i5 + "/details", schemaPath: "#/properties/projects/items/properties/details/propertyNames/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z][A-Za-z0-9_.-]{0,63}$" }, message: 'must match pattern "^[A-Za-z][A-Za-z0-9_.-]{0,63}$"', propertyName: key7 };
                      if (vErrors === null) {
                        vErrors = [err129];
                      } else {
                        vErrors.push(err129);
                      }
                      errors++;
                    }
                  }
                  var valid31 = _errs124 === errors;
                  if (!valid31) {
                    const err130 = { instancePath: instancePath + "/projects/" + i5 + "/details", schemaPath: "#/properties/projects/items/properties/details/propertyNames", keyword: "propertyNames", params: { propertyName: key7 }, message: "property name must be valid" };
                    if (vErrors === null) {
                      vErrors = [err130];
                    } else {
                      vErrors.push(err130);
                    }
                    errors++;
                  }
                }
                for (const key8 in data39) {
                  let data40 = data39[key8];
                  const _errs127 = errors;
                  let valid33 = false;
                  const _errs128 = errors;
                  if (typeof data40 === "string") {
                    if (func1(data40) > 2e3) {
                      const err131 = { instancePath: instancePath + "/projects/" + i5 + "/details/" + key8.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/projects/items/properties/details/additionalProperties/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 2e3 }, message: "must NOT have more than 2000 characters" };
                      if (vErrors === null) {
                        vErrors = [err131];
                      } else {
                        vErrors.push(err131);
                      }
                      errors++;
                    }
                    if (func1(data40) < 0) {
                      const err132 = { instancePath: instancePath + "/projects/" + i5 + "/details/" + key8.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/projects/items/properties/details/additionalProperties/anyOf/0/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                      if (vErrors === null) {
                        vErrors = [err132];
                      } else {
                        vErrors.push(err132);
                      }
                      errors++;
                    }
                  } else {
                    const err133 = { instancePath: instancePath + "/projects/" + i5 + "/details/" + key8.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/projects/items/properties/details/additionalProperties/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err133];
                    } else {
                      vErrors.push(err133);
                    }
                    errors++;
                  }
                  var _valid8 = _errs128 === errors;
                  valid33 = valid33 || _valid8;
                  const _errs130 = errors;
                  if (!(typeof data40 == "number" && isFinite(data40))) {
                    const err134 = { instancePath: instancePath + "/projects/" + i5 + "/details/" + key8.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/projects/items/properties/details/additionalProperties/anyOf/1/type", keyword: "type", params: { type: "number" }, message: "must be number" };
                    if (vErrors === null) {
                      vErrors = [err134];
                    } else {
                      vErrors.push(err134);
                    }
                    errors++;
                  }
                  var _valid8 = _errs130 === errors;
                  valid33 = valid33 || _valid8;
                  const _errs132 = errors;
                  if (typeof data40 !== "boolean") {
                    const err135 = { instancePath: instancePath + "/projects/" + i5 + "/details/" + key8.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/projects/items/properties/details/additionalProperties/anyOf/2/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
                    if (vErrors === null) {
                      vErrors = [err135];
                    } else {
                      vErrors.push(err135);
                    }
                    errors++;
                  }
                  var _valid8 = _errs132 === errors;
                  valid33 = valid33 || _valid8;
                  const _errs134 = errors;
                  if (data40 !== null) {
                    const err136 = { instancePath: instancePath + "/projects/" + i5 + "/details/" + key8.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/projects/items/properties/details/additionalProperties/anyOf/3/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                    if (vErrors === null) {
                      vErrors = [err136];
                    } else {
                      vErrors.push(err136);
                    }
                    errors++;
                  }
                  var _valid8 = _errs134 === errors;
                  valid33 = valid33 || _valid8;
                  if (!valid33) {
                    const err137 = { instancePath: instancePath + "/projects/" + i5 + "/details/" + key8.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/projects/items/properties/details/additionalProperties/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                    if (vErrors === null) {
                      vErrors = [err137];
                    } else {
                      vErrors.push(err137);
                    }
                    errors++;
                  } else {
                    errors = _errs127;
                    if (vErrors !== null) {
                      if (_errs127) {
                        vErrors.length = _errs127;
                      } else {
                        vErrors = null;
                      }
                    }
                  }
                }
              } else {
                const err138 = { instancePath: instancePath + "/projects/" + i5 + "/details", schemaPath: "#/properties/projects/items/properties/details/type", keyword: "type", params: { type: "object" }, message: "must be object" };
                if (vErrors === null) {
                  vErrors = [err138];
                } else {
                  vErrors.push(err138);
                }
                errors++;
              }
            }
          } else {
            const err139 = { instancePath: instancePath + "/projects/" + i5, schemaPath: "#/properties/projects/items/type", keyword: "type", params: { type: "object" }, message: "must be object" };
            if (vErrors === null) {
              vErrors = [err139];
            } else {
              vErrors.push(err139);
            }
            errors++;
          }
        }
      } else {
        const err140 = { instancePath: instancePath + "/projects", schemaPath: "#/properties/projects/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err140];
        } else {
          vErrors.push(err140);
        }
        errors++;
      }
    }
    if (data.education !== void 0) {
      let data41 = data.education;
      if (Array.isArray(data41)) {
        if (data41.length > 50) {
          const err141 = { instancePath: instancePath + "/education", schemaPath: "#/properties/education/maxItems", keyword: "maxItems", params: { limit: 50 }, message: "must NOT have more than 50 items" };
          if (vErrors === null) {
            vErrors = [err141];
          } else {
            vErrors.push(err141);
          }
          errors++;
        }
        if (data41.length < 0) {
          const err142 = { instancePath: instancePath + "/education", schemaPath: "#/properties/education/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
          if (vErrors === null) {
            vErrors = [err142];
          } else {
            vErrors.push(err142);
          }
          errors++;
        }
        const len8 = data41.length;
        for (let i8 = 0; i8 < len8; i8++) {
          let data42 = data41[i8];
          if (data42 && typeof data42 == "object" && !Array.isArray(data42)) {
            if (data42.itemId === void 0) {
              const err143 = { instancePath: instancePath + "/education/" + i8, schemaPath: "#/properties/education/items/required", keyword: "required", params: { missingProperty: "itemId" }, message: "must have required property 'itemId'" };
              if (vErrors === null) {
                vErrors = [err143];
              } else {
                vErrors.push(err143);
              }
              errors++;
            }
            if (data42.title === void 0) {
              const err144 = { instancePath: instancePath + "/education/" + i8, schemaPath: "#/properties/education/items/required", keyword: "required", params: { missingProperty: "title" }, message: "must have required property 'title'" };
              if (vErrors === null) {
                vErrors = [err144];
              } else {
                vErrors.push(err144);
              }
              errors++;
            }
            if (data42.bullets === void 0) {
              const err145 = { instancePath: instancePath + "/education/" + i8, schemaPath: "#/properties/education/items/required", keyword: "required", params: { missingProperty: "bullets" }, message: "must have required property 'bullets'" };
              if (vErrors === null) {
                vErrors = [err145];
              } else {
                vErrors.push(err145);
              }
              errors++;
            }
            for (const key9 in data42) {
              if (!func10.call(schema25.properties.education.items.properties, key9)) {
                const err146 = { instancePath: instancePath + "/education/" + i8, schemaPath: "#/properties/education/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key9 }, message: "must NOT have additional properties" };
                if (vErrors === null) {
                  vErrors = [err146];
                } else {
                  vErrors.push(err146);
                }
                errors++;
              }
            }
            if (data42.itemId !== void 0) {
              let data43 = data42.itemId;
              if (typeof data43 === "string") {
                if (!pattern3.test(data43)) {
                  const err147 = { instancePath: instancePath + "/education/" + i8 + "/itemId", schemaPath: "#/properties/education/items/properties/itemId/pattern", keyword: "pattern", params: { pattern: "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, message: 'must match pattern "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$"' };
                  if (vErrors === null) {
                    vErrors = [err147];
                  } else {
                    vErrors.push(err147);
                  }
                  errors++;
                }
                if (!formats0.test(data43)) {
                  const err148 = { instancePath: instancePath + "/education/" + i8 + "/itemId", schemaPath: "#/properties/education/items/properties/itemId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
                  if (vErrors === null) {
                    vErrors = [err148];
                  } else {
                    vErrors.push(err148);
                  }
                  errors++;
                }
              } else {
                const err149 = { instancePath: instancePath + "/education/" + i8 + "/itemId", schemaPath: "#/properties/education/items/properties/itemId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err149];
                } else {
                  vErrors.push(err149);
                }
                errors++;
              }
            }
            if (data42.title !== void 0) {
              let data44 = data42.title;
              if (typeof data44 === "string") {
                if (func1(data44) > 300) {
                  const err150 = { instancePath: instancePath + "/education/" + i8 + "/title", schemaPath: "#/properties/education/items/properties/title/maxLength", keyword: "maxLength", params: { limit: 300 }, message: "must NOT have more than 300 characters" };
                  if (vErrors === null) {
                    vErrors = [err150];
                  } else {
                    vErrors.push(err150);
                  }
                  errors++;
                }
                if (func1(data44) < 0) {
                  const err151 = { instancePath: instancePath + "/education/" + i8 + "/title", schemaPath: "#/properties/education/items/properties/title/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                  if (vErrors === null) {
                    vErrors = [err151];
                  } else {
                    vErrors.push(err151);
                  }
                  errors++;
                }
              } else {
                const err152 = { instancePath: instancePath + "/education/" + i8 + "/title", schemaPath: "#/properties/education/items/properties/title/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err152];
                } else {
                  vErrors.push(err152);
                }
                errors++;
              }
            }
            if (data42.subtitle !== void 0) {
              let data45 = data42.subtitle;
              if (typeof data45 === "string") {
                if (func1(data45) > 300) {
                  const err153 = { instancePath: instancePath + "/education/" + i8 + "/subtitle", schemaPath: "#/properties/education/items/properties/subtitle/maxLength", keyword: "maxLength", params: { limit: 300 }, message: "must NOT have more than 300 characters" };
                  if (vErrors === null) {
                    vErrors = [err153];
                  } else {
                    vErrors.push(err153);
                  }
                  errors++;
                }
                if (func1(data45) < 0) {
                  const err154 = { instancePath: instancePath + "/education/" + i8 + "/subtitle", schemaPath: "#/properties/education/items/properties/subtitle/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                  if (vErrors === null) {
                    vErrors = [err154];
                  } else {
                    vErrors.push(err154);
                  }
                  errors++;
                }
              } else {
                const err155 = { instancePath: instancePath + "/education/" + i8 + "/subtitle", schemaPath: "#/properties/education/items/properties/subtitle/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err155];
                } else {
                  vErrors.push(err155);
                }
                errors++;
              }
            }
            if (data42.startDate !== void 0) {
              let data46 = data42.startDate;
              const _errs148 = errors;
              let valid37 = false;
              const _errs149 = errors;
              if (!validate66(data46, { instancePath: instancePath + "/education/" + i8 + "/startDate", parentData: data42, parentDataProperty: "startDate", rootData, dynamicAnchors })) {
                vErrors = vErrors === null ? validate66.errors : vErrors.concat(validate66.errors);
                errors = vErrors.length;
              }
              var _valid9 = _errs149 === errors;
              valid37 = valid37 || _valid9;
              const _errs150 = errors;
              if (data46 !== null) {
                const err156 = { instancePath: instancePath + "/education/" + i8 + "/startDate", schemaPath: "#/properties/education/items/properties/startDate/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                if (vErrors === null) {
                  vErrors = [err156];
                } else {
                  vErrors.push(err156);
                }
                errors++;
              }
              var _valid9 = _errs150 === errors;
              valid37 = valid37 || _valid9;
              if (!valid37) {
                const err157 = { instancePath: instancePath + "/education/" + i8 + "/startDate", schemaPath: "#/properties/education/items/properties/startDate/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                if (vErrors === null) {
                  vErrors = [err157];
                } else {
                  vErrors.push(err157);
                }
                errors++;
              } else {
                errors = _errs148;
                if (vErrors !== null) {
                  if (_errs148) {
                    vErrors.length = _errs148;
                  } else {
                    vErrors = null;
                  }
                }
              }
            }
            if (data42.endDate !== void 0) {
              let data47 = data42.endDate;
              const _errs153 = errors;
              let valid38 = false;
              const _errs154 = errors;
              if (!validate66(data47, { instancePath: instancePath + "/education/" + i8 + "/endDate", parentData: data42, parentDataProperty: "endDate", rootData, dynamicAnchors })) {
                vErrors = vErrors === null ? validate66.errors : vErrors.concat(validate66.errors);
                errors = vErrors.length;
              }
              var _valid10 = _errs154 === errors;
              valid38 = valid38 || _valid10;
              const _errs155 = errors;
              if (data47 !== null) {
                const err158 = { instancePath: instancePath + "/education/" + i8 + "/endDate", schemaPath: "#/properties/education/items/properties/endDate/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                if (vErrors === null) {
                  vErrors = [err158];
                } else {
                  vErrors.push(err158);
                }
                errors++;
              }
              var _valid10 = _errs155 === errors;
              valid38 = valid38 || _valid10;
              if (!valid38) {
                const err159 = { instancePath: instancePath + "/education/" + i8 + "/endDate", schemaPath: "#/properties/education/items/properties/endDate/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                if (vErrors === null) {
                  vErrors = [err159];
                } else {
                  vErrors.push(err159);
                }
                errors++;
              } else {
                errors = _errs153;
                if (vErrors !== null) {
                  if (_errs153) {
                    vErrors.length = _errs153;
                  } else {
                    vErrors = null;
                  }
                }
              }
            }
            if (data42.current !== void 0) {
              if (typeof data42.current !== "boolean") {
                const err160 = { instancePath: instancePath + "/education/" + i8 + "/current", schemaPath: "#/properties/education/items/properties/current/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
                if (vErrors === null) {
                  vErrors = [err160];
                } else {
                  vErrors.push(err160);
                }
                errors++;
              }
            }
            if (data42.bullets !== void 0) {
              let data49 = data42.bullets;
              if (Array.isArray(data49)) {
                if (data49.length > 100) {
                  const err161 = { instancePath: instancePath + "/education/" + i8 + "/bullets", schemaPath: "#/properties/education/items/properties/bullets/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
                  if (vErrors === null) {
                    vErrors = [err161];
                  } else {
                    vErrors.push(err161);
                  }
                  errors++;
                }
                if (data49.length < 0) {
                  const err162 = { instancePath: instancePath + "/education/" + i8 + "/bullets", schemaPath: "#/properties/education/items/properties/bullets/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
                  if (vErrors === null) {
                    vErrors = [err162];
                  } else {
                    vErrors.push(err162);
                  }
                  errors++;
                }
                const len9 = data49.length;
                for (let i9 = 0; i9 < len9; i9++) {
                  let data50 = data49[i9];
                  if (typeof data50 === "string") {
                    if (func1(data50) > 4e3) {
                      const err163 = { instancePath: instancePath + "/education/" + i8 + "/bullets/" + i9, schemaPath: "#/properties/education/items/properties/bullets/items/maxLength", keyword: "maxLength", params: { limit: 4e3 }, message: "must NOT have more than 4000 characters" };
                      if (vErrors === null) {
                        vErrors = [err163];
                      } else {
                        vErrors.push(err163);
                      }
                      errors++;
                    }
                    if (func1(data50) < 1) {
                      const err164 = { instancePath: instancePath + "/education/" + i8 + "/bullets/" + i9, schemaPath: "#/properties/education/items/properties/bullets/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                      if (vErrors === null) {
                        vErrors = [err164];
                      } else {
                        vErrors.push(err164);
                      }
                      errors++;
                    }
                  } else {
                    const err165 = { instancePath: instancePath + "/education/" + i8 + "/bullets/" + i9, schemaPath: "#/properties/education/items/properties/bullets/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err165];
                    } else {
                      vErrors.push(err165);
                    }
                    errors++;
                  }
                }
              } else {
                const err166 = { instancePath: instancePath + "/education/" + i8 + "/bullets", schemaPath: "#/properties/education/items/properties/bullets/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                if (vErrors === null) {
                  vErrors = [err166];
                } else {
                  vErrors.push(err166);
                }
                errors++;
              }
            }
            if (data42.keywords !== void 0) {
              let data51 = data42.keywords;
              if (Array.isArray(data51)) {
                if (data51.length > 100) {
                  const err167 = { instancePath: instancePath + "/education/" + i8 + "/keywords", schemaPath: "#/properties/education/items/properties/keywords/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
                  if (vErrors === null) {
                    vErrors = [err167];
                  } else {
                    vErrors.push(err167);
                  }
                  errors++;
                }
                if (data51.length < 0) {
                  const err168 = { instancePath: instancePath + "/education/" + i8 + "/keywords", schemaPath: "#/properties/education/items/properties/keywords/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
                  if (vErrors === null) {
                    vErrors = [err168];
                  } else {
                    vErrors.push(err168);
                  }
                  errors++;
                }
                const len10 = data51.length;
                for (let i10 = 0; i10 < len10; i10++) {
                  let data52 = data51[i10];
                  if (typeof data52 === "string") {
                    if (func1(data52) > 100) {
                      const err169 = { instancePath: instancePath + "/education/" + i8 + "/keywords/" + i10, schemaPath: "#/properties/education/items/properties/keywords/items/maxLength", keyword: "maxLength", params: { limit: 100 }, message: "must NOT have more than 100 characters" };
                      if (vErrors === null) {
                        vErrors = [err169];
                      } else {
                        vErrors.push(err169);
                      }
                      errors++;
                    }
                    if (func1(data52) < 1) {
                      const err170 = { instancePath: instancePath + "/education/" + i8 + "/keywords/" + i10, schemaPath: "#/properties/education/items/properties/keywords/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                      if (vErrors === null) {
                        vErrors = [err170];
                      } else {
                        vErrors.push(err170);
                      }
                      errors++;
                    }
                  } else {
                    const err171 = { instancePath: instancePath + "/education/" + i8 + "/keywords/" + i10, schemaPath: "#/properties/education/items/properties/keywords/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err171];
                    } else {
                      vErrors.push(err171);
                    }
                    errors++;
                  }
                }
              } else {
                const err172 = { instancePath: instancePath + "/education/" + i8 + "/keywords", schemaPath: "#/properties/education/items/properties/keywords/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                if (vErrors === null) {
                  vErrors = [err172];
                } else {
                  vErrors.push(err172);
                }
                errors++;
              }
            }
            if (data42.details !== void 0) {
              let data53 = data42.details;
              if (data53 && typeof data53 == "object" && !Array.isArray(data53)) {
                if (Object.keys(data53).length > 64) {
                  const err173 = { instancePath: instancePath + "/education/" + i8 + "/details", schemaPath: "#/properties/education/items/properties/details/maxProperties", keyword: "maxProperties", params: { limit: 64 }, message: "must NOT have more than 64 properties" };
                  if (vErrors === null) {
                    vErrors = [err173];
                  } else {
                    vErrors.push(err173);
                  }
                  errors++;
                }
                for (const key10 in data53) {
                  const _errs170 = errors;
                  if (typeof key10 === "string") {
                    if (!pattern7.test(key10)) {
                      const err174 = { instancePath: instancePath + "/education/" + i8 + "/details", schemaPath: "#/properties/education/items/properties/details/propertyNames/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z][A-Za-z0-9_.-]{0,63}$" }, message: 'must match pattern "^[A-Za-z][A-Za-z0-9_.-]{0,63}$"', propertyName: key10 };
                      if (vErrors === null) {
                        vErrors = [err174];
                      } else {
                        vErrors.push(err174);
                      }
                      errors++;
                    }
                  }
                  var valid43 = _errs170 === errors;
                  if (!valid43) {
                    const err175 = { instancePath: instancePath + "/education/" + i8 + "/details", schemaPath: "#/properties/education/items/properties/details/propertyNames", keyword: "propertyNames", params: { propertyName: key10 }, message: "property name must be valid" };
                    if (vErrors === null) {
                      vErrors = [err175];
                    } else {
                      vErrors.push(err175);
                    }
                    errors++;
                  }
                }
                for (const key11 in data53) {
                  let data54 = data53[key11];
                  const _errs173 = errors;
                  let valid45 = false;
                  const _errs174 = errors;
                  if (typeof data54 === "string") {
                    if (func1(data54) > 2e3) {
                      const err176 = { instancePath: instancePath + "/education/" + i8 + "/details/" + key11.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/education/items/properties/details/additionalProperties/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 2e3 }, message: "must NOT have more than 2000 characters" };
                      if (vErrors === null) {
                        vErrors = [err176];
                      } else {
                        vErrors.push(err176);
                      }
                      errors++;
                    }
                    if (func1(data54) < 0) {
                      const err177 = { instancePath: instancePath + "/education/" + i8 + "/details/" + key11.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/education/items/properties/details/additionalProperties/anyOf/0/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                      if (vErrors === null) {
                        vErrors = [err177];
                      } else {
                        vErrors.push(err177);
                      }
                      errors++;
                    }
                  } else {
                    const err178 = { instancePath: instancePath + "/education/" + i8 + "/details/" + key11.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/education/items/properties/details/additionalProperties/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err178];
                    } else {
                      vErrors.push(err178);
                    }
                    errors++;
                  }
                  var _valid11 = _errs174 === errors;
                  valid45 = valid45 || _valid11;
                  const _errs176 = errors;
                  if (!(typeof data54 == "number" && isFinite(data54))) {
                    const err179 = { instancePath: instancePath + "/education/" + i8 + "/details/" + key11.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/education/items/properties/details/additionalProperties/anyOf/1/type", keyword: "type", params: { type: "number" }, message: "must be number" };
                    if (vErrors === null) {
                      vErrors = [err179];
                    } else {
                      vErrors.push(err179);
                    }
                    errors++;
                  }
                  var _valid11 = _errs176 === errors;
                  valid45 = valid45 || _valid11;
                  const _errs178 = errors;
                  if (typeof data54 !== "boolean") {
                    const err180 = { instancePath: instancePath + "/education/" + i8 + "/details/" + key11.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/education/items/properties/details/additionalProperties/anyOf/2/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
                    if (vErrors === null) {
                      vErrors = [err180];
                    } else {
                      vErrors.push(err180);
                    }
                    errors++;
                  }
                  var _valid11 = _errs178 === errors;
                  valid45 = valid45 || _valid11;
                  const _errs180 = errors;
                  if (data54 !== null) {
                    const err181 = { instancePath: instancePath + "/education/" + i8 + "/details/" + key11.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/education/items/properties/details/additionalProperties/anyOf/3/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                    if (vErrors === null) {
                      vErrors = [err181];
                    } else {
                      vErrors.push(err181);
                    }
                    errors++;
                  }
                  var _valid11 = _errs180 === errors;
                  valid45 = valid45 || _valid11;
                  if (!valid45) {
                    const err182 = { instancePath: instancePath + "/education/" + i8 + "/details/" + key11.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/education/items/properties/details/additionalProperties/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                    if (vErrors === null) {
                      vErrors = [err182];
                    } else {
                      vErrors.push(err182);
                    }
                    errors++;
                  } else {
                    errors = _errs173;
                    if (vErrors !== null) {
                      if (_errs173) {
                        vErrors.length = _errs173;
                      } else {
                        vErrors = null;
                      }
                    }
                  }
                }
              } else {
                const err183 = { instancePath: instancePath + "/education/" + i8 + "/details", schemaPath: "#/properties/education/items/properties/details/type", keyword: "type", params: { type: "object" }, message: "must be object" };
                if (vErrors === null) {
                  vErrors = [err183];
                } else {
                  vErrors.push(err183);
                }
                errors++;
              }
            }
          } else {
            const err184 = { instancePath: instancePath + "/education/" + i8, schemaPath: "#/properties/education/items/type", keyword: "type", params: { type: "object" }, message: "must be object" };
            if (vErrors === null) {
              vErrors = [err184];
            } else {
              vErrors.push(err184);
            }
            errors++;
          }
        }
      } else {
        const err185 = { instancePath: instancePath + "/education", schemaPath: "#/properties/education/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err185];
        } else {
          vErrors.push(err185);
        }
        errors++;
      }
    }
    if (data.skills !== void 0) {
      let data55 = data.skills;
      if (Array.isArray(data55)) {
        if (data55.length > 100) {
          const err186 = { instancePath: instancePath + "/skills", schemaPath: "#/properties/skills/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
          if (vErrors === null) {
            vErrors = [err186];
          } else {
            vErrors.push(err186);
          }
          errors++;
        }
        if (data55.length < 0) {
          const err187 = { instancePath: instancePath + "/skills", schemaPath: "#/properties/skills/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
          if (vErrors === null) {
            vErrors = [err187];
          } else {
            vErrors.push(err187);
          }
          errors++;
        }
        const len11 = data55.length;
        for (let i11 = 0; i11 < len11; i11++) {
          let data56 = data55[i11];
          if (data56 && typeof data56 == "object" && !Array.isArray(data56)) {
            if (data56.itemId === void 0) {
              const err188 = { instancePath: instancePath + "/skills/" + i11, schemaPath: "#/properties/skills/items/required", keyword: "required", params: { missingProperty: "itemId" }, message: "must have required property 'itemId'" };
              if (vErrors === null) {
                vErrors = [err188];
              } else {
                vErrors.push(err188);
              }
              errors++;
            }
            if (data56.title === void 0) {
              const err189 = { instancePath: instancePath + "/skills/" + i11, schemaPath: "#/properties/skills/items/required", keyword: "required", params: { missingProperty: "title" }, message: "must have required property 'title'" };
              if (vErrors === null) {
                vErrors = [err189];
              } else {
                vErrors.push(err189);
              }
              errors++;
            }
            if (data56.bullets === void 0) {
              const err190 = { instancePath: instancePath + "/skills/" + i11, schemaPath: "#/properties/skills/items/required", keyword: "required", params: { missingProperty: "bullets" }, message: "must have required property 'bullets'" };
              if (vErrors === null) {
                vErrors = [err190];
              } else {
                vErrors.push(err190);
              }
              errors++;
            }
            for (const key12 in data56) {
              if (!func10.call(schema25.properties.skills.items.properties, key12)) {
                const err191 = { instancePath: instancePath + "/skills/" + i11, schemaPath: "#/properties/skills/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key12 }, message: "must NOT have additional properties" };
                if (vErrors === null) {
                  vErrors = [err191];
                } else {
                  vErrors.push(err191);
                }
                errors++;
              }
            }
            if (data56.itemId !== void 0) {
              let data57 = data56.itemId;
              if (typeof data57 === "string") {
                if (!pattern3.test(data57)) {
                  const err192 = { instancePath: instancePath + "/skills/" + i11 + "/itemId", schemaPath: "#/properties/skills/items/properties/itemId/pattern", keyword: "pattern", params: { pattern: "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, message: 'must match pattern "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$"' };
                  if (vErrors === null) {
                    vErrors = [err192];
                  } else {
                    vErrors.push(err192);
                  }
                  errors++;
                }
                if (!formats0.test(data57)) {
                  const err193 = { instancePath: instancePath + "/skills/" + i11 + "/itemId", schemaPath: "#/properties/skills/items/properties/itemId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
                  if (vErrors === null) {
                    vErrors = [err193];
                  } else {
                    vErrors.push(err193);
                  }
                  errors++;
                }
              } else {
                const err194 = { instancePath: instancePath + "/skills/" + i11 + "/itemId", schemaPath: "#/properties/skills/items/properties/itemId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err194];
                } else {
                  vErrors.push(err194);
                }
                errors++;
              }
            }
            if (data56.title !== void 0) {
              let data58 = data56.title;
              if (typeof data58 === "string") {
                if (func1(data58) > 300) {
                  const err195 = { instancePath: instancePath + "/skills/" + i11 + "/title", schemaPath: "#/properties/skills/items/properties/title/maxLength", keyword: "maxLength", params: { limit: 300 }, message: "must NOT have more than 300 characters" };
                  if (vErrors === null) {
                    vErrors = [err195];
                  } else {
                    vErrors.push(err195);
                  }
                  errors++;
                }
                if (func1(data58) < 0) {
                  const err196 = { instancePath: instancePath + "/skills/" + i11 + "/title", schemaPath: "#/properties/skills/items/properties/title/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                  if (vErrors === null) {
                    vErrors = [err196];
                  } else {
                    vErrors.push(err196);
                  }
                  errors++;
                }
              } else {
                const err197 = { instancePath: instancePath + "/skills/" + i11 + "/title", schemaPath: "#/properties/skills/items/properties/title/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err197];
                } else {
                  vErrors.push(err197);
                }
                errors++;
              }
            }
            if (data56.subtitle !== void 0) {
              let data59 = data56.subtitle;
              if (typeof data59 === "string") {
                if (func1(data59) > 300) {
                  const err198 = { instancePath: instancePath + "/skills/" + i11 + "/subtitle", schemaPath: "#/properties/skills/items/properties/subtitle/maxLength", keyword: "maxLength", params: { limit: 300 }, message: "must NOT have more than 300 characters" };
                  if (vErrors === null) {
                    vErrors = [err198];
                  } else {
                    vErrors.push(err198);
                  }
                  errors++;
                }
                if (func1(data59) < 0) {
                  const err199 = { instancePath: instancePath + "/skills/" + i11 + "/subtitle", schemaPath: "#/properties/skills/items/properties/subtitle/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                  if (vErrors === null) {
                    vErrors = [err199];
                  } else {
                    vErrors.push(err199);
                  }
                  errors++;
                }
              } else {
                const err200 = { instancePath: instancePath + "/skills/" + i11 + "/subtitle", schemaPath: "#/properties/skills/items/properties/subtitle/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err200];
                } else {
                  vErrors.push(err200);
                }
                errors++;
              }
            }
            if (data56.startDate !== void 0) {
              let data60 = data56.startDate;
              const _errs194 = errors;
              let valid49 = false;
              const _errs195 = errors;
              if (!validate66(data60, { instancePath: instancePath + "/skills/" + i11 + "/startDate", parentData: data56, parentDataProperty: "startDate", rootData, dynamicAnchors })) {
                vErrors = vErrors === null ? validate66.errors : vErrors.concat(validate66.errors);
                errors = vErrors.length;
              }
              var _valid12 = _errs195 === errors;
              valid49 = valid49 || _valid12;
              const _errs196 = errors;
              if (data60 !== null) {
                const err201 = { instancePath: instancePath + "/skills/" + i11 + "/startDate", schemaPath: "#/properties/skills/items/properties/startDate/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                if (vErrors === null) {
                  vErrors = [err201];
                } else {
                  vErrors.push(err201);
                }
                errors++;
              }
              var _valid12 = _errs196 === errors;
              valid49 = valid49 || _valid12;
              if (!valid49) {
                const err202 = { instancePath: instancePath + "/skills/" + i11 + "/startDate", schemaPath: "#/properties/skills/items/properties/startDate/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                if (vErrors === null) {
                  vErrors = [err202];
                } else {
                  vErrors.push(err202);
                }
                errors++;
              } else {
                errors = _errs194;
                if (vErrors !== null) {
                  if (_errs194) {
                    vErrors.length = _errs194;
                  } else {
                    vErrors = null;
                  }
                }
              }
            }
            if (data56.endDate !== void 0) {
              let data61 = data56.endDate;
              const _errs199 = errors;
              let valid50 = false;
              const _errs200 = errors;
              if (!validate66(data61, { instancePath: instancePath + "/skills/" + i11 + "/endDate", parentData: data56, parentDataProperty: "endDate", rootData, dynamicAnchors })) {
                vErrors = vErrors === null ? validate66.errors : vErrors.concat(validate66.errors);
                errors = vErrors.length;
              }
              var _valid13 = _errs200 === errors;
              valid50 = valid50 || _valid13;
              const _errs201 = errors;
              if (data61 !== null) {
                const err203 = { instancePath: instancePath + "/skills/" + i11 + "/endDate", schemaPath: "#/properties/skills/items/properties/endDate/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                if (vErrors === null) {
                  vErrors = [err203];
                } else {
                  vErrors.push(err203);
                }
                errors++;
              }
              var _valid13 = _errs201 === errors;
              valid50 = valid50 || _valid13;
              if (!valid50) {
                const err204 = { instancePath: instancePath + "/skills/" + i11 + "/endDate", schemaPath: "#/properties/skills/items/properties/endDate/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                if (vErrors === null) {
                  vErrors = [err204];
                } else {
                  vErrors.push(err204);
                }
                errors++;
              } else {
                errors = _errs199;
                if (vErrors !== null) {
                  if (_errs199) {
                    vErrors.length = _errs199;
                  } else {
                    vErrors = null;
                  }
                }
              }
            }
            if (data56.current !== void 0) {
              if (typeof data56.current !== "boolean") {
                const err205 = { instancePath: instancePath + "/skills/" + i11 + "/current", schemaPath: "#/properties/skills/items/properties/current/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
                if (vErrors === null) {
                  vErrors = [err205];
                } else {
                  vErrors.push(err205);
                }
                errors++;
              }
            }
            if (data56.bullets !== void 0) {
              let data63 = data56.bullets;
              if (Array.isArray(data63)) {
                if (data63.length > 100) {
                  const err206 = { instancePath: instancePath + "/skills/" + i11 + "/bullets", schemaPath: "#/properties/skills/items/properties/bullets/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
                  if (vErrors === null) {
                    vErrors = [err206];
                  } else {
                    vErrors.push(err206);
                  }
                  errors++;
                }
                if (data63.length < 0) {
                  const err207 = { instancePath: instancePath + "/skills/" + i11 + "/bullets", schemaPath: "#/properties/skills/items/properties/bullets/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
                  if (vErrors === null) {
                    vErrors = [err207];
                  } else {
                    vErrors.push(err207);
                  }
                  errors++;
                }
                const len12 = data63.length;
                for (let i12 = 0; i12 < len12; i12++) {
                  let data64 = data63[i12];
                  if (typeof data64 === "string") {
                    if (func1(data64) > 4e3) {
                      const err208 = { instancePath: instancePath + "/skills/" + i11 + "/bullets/" + i12, schemaPath: "#/properties/skills/items/properties/bullets/items/maxLength", keyword: "maxLength", params: { limit: 4e3 }, message: "must NOT have more than 4000 characters" };
                      if (vErrors === null) {
                        vErrors = [err208];
                      } else {
                        vErrors.push(err208);
                      }
                      errors++;
                    }
                    if (func1(data64) < 1) {
                      const err209 = { instancePath: instancePath + "/skills/" + i11 + "/bullets/" + i12, schemaPath: "#/properties/skills/items/properties/bullets/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                      if (vErrors === null) {
                        vErrors = [err209];
                      } else {
                        vErrors.push(err209);
                      }
                      errors++;
                    }
                  } else {
                    const err210 = { instancePath: instancePath + "/skills/" + i11 + "/bullets/" + i12, schemaPath: "#/properties/skills/items/properties/bullets/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err210];
                    } else {
                      vErrors.push(err210);
                    }
                    errors++;
                  }
                }
              } else {
                const err211 = { instancePath: instancePath + "/skills/" + i11 + "/bullets", schemaPath: "#/properties/skills/items/properties/bullets/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                if (vErrors === null) {
                  vErrors = [err211];
                } else {
                  vErrors.push(err211);
                }
                errors++;
              }
            }
            if (data56.keywords !== void 0) {
              let data65 = data56.keywords;
              if (Array.isArray(data65)) {
                if (data65.length > 100) {
                  const err212 = { instancePath: instancePath + "/skills/" + i11 + "/keywords", schemaPath: "#/properties/skills/items/properties/keywords/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
                  if (vErrors === null) {
                    vErrors = [err212];
                  } else {
                    vErrors.push(err212);
                  }
                  errors++;
                }
                if (data65.length < 0) {
                  const err213 = { instancePath: instancePath + "/skills/" + i11 + "/keywords", schemaPath: "#/properties/skills/items/properties/keywords/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
                  if (vErrors === null) {
                    vErrors = [err213];
                  } else {
                    vErrors.push(err213);
                  }
                  errors++;
                }
                const len13 = data65.length;
                for (let i13 = 0; i13 < len13; i13++) {
                  let data66 = data65[i13];
                  if (typeof data66 === "string") {
                    if (func1(data66) > 100) {
                      const err214 = { instancePath: instancePath + "/skills/" + i11 + "/keywords/" + i13, schemaPath: "#/properties/skills/items/properties/keywords/items/maxLength", keyword: "maxLength", params: { limit: 100 }, message: "must NOT have more than 100 characters" };
                      if (vErrors === null) {
                        vErrors = [err214];
                      } else {
                        vErrors.push(err214);
                      }
                      errors++;
                    }
                    if (func1(data66) < 1) {
                      const err215 = { instancePath: instancePath + "/skills/" + i11 + "/keywords/" + i13, schemaPath: "#/properties/skills/items/properties/keywords/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                      if (vErrors === null) {
                        vErrors = [err215];
                      } else {
                        vErrors.push(err215);
                      }
                      errors++;
                    }
                  } else {
                    const err216 = { instancePath: instancePath + "/skills/" + i11 + "/keywords/" + i13, schemaPath: "#/properties/skills/items/properties/keywords/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err216];
                    } else {
                      vErrors.push(err216);
                    }
                    errors++;
                  }
                }
              } else {
                const err217 = { instancePath: instancePath + "/skills/" + i11 + "/keywords", schemaPath: "#/properties/skills/items/properties/keywords/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                if (vErrors === null) {
                  vErrors = [err217];
                } else {
                  vErrors.push(err217);
                }
                errors++;
              }
            }
            if (data56.details !== void 0) {
              let data67 = data56.details;
              if (data67 && typeof data67 == "object" && !Array.isArray(data67)) {
                if (Object.keys(data67).length > 64) {
                  const err218 = { instancePath: instancePath + "/skills/" + i11 + "/details", schemaPath: "#/properties/skills/items/properties/details/maxProperties", keyword: "maxProperties", params: { limit: 64 }, message: "must NOT have more than 64 properties" };
                  if (vErrors === null) {
                    vErrors = [err218];
                  } else {
                    vErrors.push(err218);
                  }
                  errors++;
                }
                for (const key13 in data67) {
                  const _errs216 = errors;
                  if (typeof key13 === "string") {
                    if (!pattern7.test(key13)) {
                      const err219 = { instancePath: instancePath + "/skills/" + i11 + "/details", schemaPath: "#/properties/skills/items/properties/details/propertyNames/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z][A-Za-z0-9_.-]{0,63}$" }, message: 'must match pattern "^[A-Za-z][A-Za-z0-9_.-]{0,63}$"', propertyName: key13 };
                      if (vErrors === null) {
                        vErrors = [err219];
                      } else {
                        vErrors.push(err219);
                      }
                      errors++;
                    }
                  }
                  var valid55 = _errs216 === errors;
                  if (!valid55) {
                    const err220 = { instancePath: instancePath + "/skills/" + i11 + "/details", schemaPath: "#/properties/skills/items/properties/details/propertyNames", keyword: "propertyNames", params: { propertyName: key13 }, message: "property name must be valid" };
                    if (vErrors === null) {
                      vErrors = [err220];
                    } else {
                      vErrors.push(err220);
                    }
                    errors++;
                  }
                }
                for (const key14 in data67) {
                  let data68 = data67[key14];
                  const _errs219 = errors;
                  let valid57 = false;
                  const _errs220 = errors;
                  if (typeof data68 === "string") {
                    if (func1(data68) > 2e3) {
                      const err221 = { instancePath: instancePath + "/skills/" + i11 + "/details/" + key14.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/skills/items/properties/details/additionalProperties/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 2e3 }, message: "must NOT have more than 2000 characters" };
                      if (vErrors === null) {
                        vErrors = [err221];
                      } else {
                        vErrors.push(err221);
                      }
                      errors++;
                    }
                    if (func1(data68) < 0) {
                      const err222 = { instancePath: instancePath + "/skills/" + i11 + "/details/" + key14.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/skills/items/properties/details/additionalProperties/anyOf/0/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                      if (vErrors === null) {
                        vErrors = [err222];
                      } else {
                        vErrors.push(err222);
                      }
                      errors++;
                    }
                  } else {
                    const err223 = { instancePath: instancePath + "/skills/" + i11 + "/details/" + key14.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/skills/items/properties/details/additionalProperties/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err223];
                    } else {
                      vErrors.push(err223);
                    }
                    errors++;
                  }
                  var _valid14 = _errs220 === errors;
                  valid57 = valid57 || _valid14;
                  const _errs222 = errors;
                  if (!(typeof data68 == "number" && isFinite(data68))) {
                    const err224 = { instancePath: instancePath + "/skills/" + i11 + "/details/" + key14.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/skills/items/properties/details/additionalProperties/anyOf/1/type", keyword: "type", params: { type: "number" }, message: "must be number" };
                    if (vErrors === null) {
                      vErrors = [err224];
                    } else {
                      vErrors.push(err224);
                    }
                    errors++;
                  }
                  var _valid14 = _errs222 === errors;
                  valid57 = valid57 || _valid14;
                  const _errs224 = errors;
                  if (typeof data68 !== "boolean") {
                    const err225 = { instancePath: instancePath + "/skills/" + i11 + "/details/" + key14.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/skills/items/properties/details/additionalProperties/anyOf/2/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
                    if (vErrors === null) {
                      vErrors = [err225];
                    } else {
                      vErrors.push(err225);
                    }
                    errors++;
                  }
                  var _valid14 = _errs224 === errors;
                  valid57 = valid57 || _valid14;
                  const _errs226 = errors;
                  if (data68 !== null) {
                    const err226 = { instancePath: instancePath + "/skills/" + i11 + "/details/" + key14.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/skills/items/properties/details/additionalProperties/anyOf/3/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                    if (vErrors === null) {
                      vErrors = [err226];
                    } else {
                      vErrors.push(err226);
                    }
                    errors++;
                  }
                  var _valid14 = _errs226 === errors;
                  valid57 = valid57 || _valid14;
                  if (!valid57) {
                    const err227 = { instancePath: instancePath + "/skills/" + i11 + "/details/" + key14.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/skills/items/properties/details/additionalProperties/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                    if (vErrors === null) {
                      vErrors = [err227];
                    } else {
                      vErrors.push(err227);
                    }
                    errors++;
                  } else {
                    errors = _errs219;
                    if (vErrors !== null) {
                      if (_errs219) {
                        vErrors.length = _errs219;
                      } else {
                        vErrors = null;
                      }
                    }
                  }
                }
              } else {
                const err228 = { instancePath: instancePath + "/skills/" + i11 + "/details", schemaPath: "#/properties/skills/items/properties/details/type", keyword: "type", params: { type: "object" }, message: "must be object" };
                if (vErrors === null) {
                  vErrors = [err228];
                } else {
                  vErrors.push(err228);
                }
                errors++;
              }
            }
          } else {
            const err229 = { instancePath: instancePath + "/skills/" + i11, schemaPath: "#/properties/skills/items/type", keyword: "type", params: { type: "object" }, message: "must be object" };
            if (vErrors === null) {
              vErrors = [err229];
            } else {
              vErrors.push(err229);
            }
            errors++;
          }
        }
      } else {
        const err230 = { instancePath: instancePath + "/skills", schemaPath: "#/properties/skills/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err230];
        } else {
          vErrors.push(err230);
        }
        errors++;
      }
    }
    if (data.certifications !== void 0) {
      let data69 = data.certifications;
      if (Array.isArray(data69)) {
        if (data69.length > 50) {
          const err231 = { instancePath: instancePath + "/certifications", schemaPath: "#/properties/certifications/maxItems", keyword: "maxItems", params: { limit: 50 }, message: "must NOT have more than 50 items" };
          if (vErrors === null) {
            vErrors = [err231];
          } else {
            vErrors.push(err231);
          }
          errors++;
        }
        if (data69.length < 0) {
          const err232 = { instancePath: instancePath + "/certifications", schemaPath: "#/properties/certifications/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
          if (vErrors === null) {
            vErrors = [err232];
          } else {
            vErrors.push(err232);
          }
          errors++;
        }
        const len14 = data69.length;
        for (let i14 = 0; i14 < len14; i14++) {
          let data70 = data69[i14];
          if (data70 && typeof data70 == "object" && !Array.isArray(data70)) {
            if (data70.itemId === void 0) {
              const err233 = { instancePath: instancePath + "/certifications/" + i14, schemaPath: "#/properties/certifications/items/required", keyword: "required", params: { missingProperty: "itemId" }, message: "must have required property 'itemId'" };
              if (vErrors === null) {
                vErrors = [err233];
              } else {
                vErrors.push(err233);
              }
              errors++;
            }
            if (data70.title === void 0) {
              const err234 = { instancePath: instancePath + "/certifications/" + i14, schemaPath: "#/properties/certifications/items/required", keyword: "required", params: { missingProperty: "title" }, message: "must have required property 'title'" };
              if (vErrors === null) {
                vErrors = [err234];
              } else {
                vErrors.push(err234);
              }
              errors++;
            }
            if (data70.bullets === void 0) {
              const err235 = { instancePath: instancePath + "/certifications/" + i14, schemaPath: "#/properties/certifications/items/required", keyword: "required", params: { missingProperty: "bullets" }, message: "must have required property 'bullets'" };
              if (vErrors === null) {
                vErrors = [err235];
              } else {
                vErrors.push(err235);
              }
              errors++;
            }
            for (const key15 in data70) {
              if (!func10.call(schema25.properties.certifications.items.properties, key15)) {
                const err236 = { instancePath: instancePath + "/certifications/" + i14, schemaPath: "#/properties/certifications/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key15 }, message: "must NOT have additional properties" };
                if (vErrors === null) {
                  vErrors = [err236];
                } else {
                  vErrors.push(err236);
                }
                errors++;
              }
            }
            if (data70.itemId !== void 0) {
              let data71 = data70.itemId;
              if (typeof data71 === "string") {
                if (!pattern3.test(data71)) {
                  const err237 = { instancePath: instancePath + "/certifications/" + i14 + "/itemId", schemaPath: "#/properties/certifications/items/properties/itemId/pattern", keyword: "pattern", params: { pattern: "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, message: 'must match pattern "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$"' };
                  if (vErrors === null) {
                    vErrors = [err237];
                  } else {
                    vErrors.push(err237);
                  }
                  errors++;
                }
                if (!formats0.test(data71)) {
                  const err238 = { instancePath: instancePath + "/certifications/" + i14 + "/itemId", schemaPath: "#/properties/certifications/items/properties/itemId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
                  if (vErrors === null) {
                    vErrors = [err238];
                  } else {
                    vErrors.push(err238);
                  }
                  errors++;
                }
              } else {
                const err239 = { instancePath: instancePath + "/certifications/" + i14 + "/itemId", schemaPath: "#/properties/certifications/items/properties/itemId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err239];
                } else {
                  vErrors.push(err239);
                }
                errors++;
              }
            }
            if (data70.title !== void 0) {
              let data72 = data70.title;
              if (typeof data72 === "string") {
                if (func1(data72) > 300) {
                  const err240 = { instancePath: instancePath + "/certifications/" + i14 + "/title", schemaPath: "#/properties/certifications/items/properties/title/maxLength", keyword: "maxLength", params: { limit: 300 }, message: "must NOT have more than 300 characters" };
                  if (vErrors === null) {
                    vErrors = [err240];
                  } else {
                    vErrors.push(err240);
                  }
                  errors++;
                }
                if (func1(data72) < 0) {
                  const err241 = { instancePath: instancePath + "/certifications/" + i14 + "/title", schemaPath: "#/properties/certifications/items/properties/title/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                  if (vErrors === null) {
                    vErrors = [err241];
                  } else {
                    vErrors.push(err241);
                  }
                  errors++;
                }
              } else {
                const err242 = { instancePath: instancePath + "/certifications/" + i14 + "/title", schemaPath: "#/properties/certifications/items/properties/title/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err242];
                } else {
                  vErrors.push(err242);
                }
                errors++;
              }
            }
            if (data70.subtitle !== void 0) {
              let data73 = data70.subtitle;
              if (typeof data73 === "string") {
                if (func1(data73) > 300) {
                  const err243 = { instancePath: instancePath + "/certifications/" + i14 + "/subtitle", schemaPath: "#/properties/certifications/items/properties/subtitle/maxLength", keyword: "maxLength", params: { limit: 300 }, message: "must NOT have more than 300 characters" };
                  if (vErrors === null) {
                    vErrors = [err243];
                  } else {
                    vErrors.push(err243);
                  }
                  errors++;
                }
                if (func1(data73) < 0) {
                  const err244 = { instancePath: instancePath + "/certifications/" + i14 + "/subtitle", schemaPath: "#/properties/certifications/items/properties/subtitle/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                  if (vErrors === null) {
                    vErrors = [err244];
                  } else {
                    vErrors.push(err244);
                  }
                  errors++;
                }
              } else {
                const err245 = { instancePath: instancePath + "/certifications/" + i14 + "/subtitle", schemaPath: "#/properties/certifications/items/properties/subtitle/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err245];
                } else {
                  vErrors.push(err245);
                }
                errors++;
              }
            }
            if (data70.startDate !== void 0) {
              let data74 = data70.startDate;
              const _errs240 = errors;
              let valid61 = false;
              const _errs241 = errors;
              if (!validate66(data74, { instancePath: instancePath + "/certifications/" + i14 + "/startDate", parentData: data70, parentDataProperty: "startDate", rootData, dynamicAnchors })) {
                vErrors = vErrors === null ? validate66.errors : vErrors.concat(validate66.errors);
                errors = vErrors.length;
              }
              var _valid15 = _errs241 === errors;
              valid61 = valid61 || _valid15;
              const _errs242 = errors;
              if (data74 !== null) {
                const err246 = { instancePath: instancePath + "/certifications/" + i14 + "/startDate", schemaPath: "#/properties/certifications/items/properties/startDate/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                if (vErrors === null) {
                  vErrors = [err246];
                } else {
                  vErrors.push(err246);
                }
                errors++;
              }
              var _valid15 = _errs242 === errors;
              valid61 = valid61 || _valid15;
              if (!valid61) {
                const err247 = { instancePath: instancePath + "/certifications/" + i14 + "/startDate", schemaPath: "#/properties/certifications/items/properties/startDate/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                if (vErrors === null) {
                  vErrors = [err247];
                } else {
                  vErrors.push(err247);
                }
                errors++;
              } else {
                errors = _errs240;
                if (vErrors !== null) {
                  if (_errs240) {
                    vErrors.length = _errs240;
                  } else {
                    vErrors = null;
                  }
                }
              }
            }
            if (data70.endDate !== void 0) {
              let data75 = data70.endDate;
              const _errs245 = errors;
              let valid62 = false;
              const _errs246 = errors;
              if (!validate66(data75, { instancePath: instancePath + "/certifications/" + i14 + "/endDate", parentData: data70, parentDataProperty: "endDate", rootData, dynamicAnchors })) {
                vErrors = vErrors === null ? validate66.errors : vErrors.concat(validate66.errors);
                errors = vErrors.length;
              }
              var _valid16 = _errs246 === errors;
              valid62 = valid62 || _valid16;
              const _errs247 = errors;
              if (data75 !== null) {
                const err248 = { instancePath: instancePath + "/certifications/" + i14 + "/endDate", schemaPath: "#/properties/certifications/items/properties/endDate/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                if (vErrors === null) {
                  vErrors = [err248];
                } else {
                  vErrors.push(err248);
                }
                errors++;
              }
              var _valid16 = _errs247 === errors;
              valid62 = valid62 || _valid16;
              if (!valid62) {
                const err249 = { instancePath: instancePath + "/certifications/" + i14 + "/endDate", schemaPath: "#/properties/certifications/items/properties/endDate/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                if (vErrors === null) {
                  vErrors = [err249];
                } else {
                  vErrors.push(err249);
                }
                errors++;
              } else {
                errors = _errs245;
                if (vErrors !== null) {
                  if (_errs245) {
                    vErrors.length = _errs245;
                  } else {
                    vErrors = null;
                  }
                }
              }
            }
            if (data70.current !== void 0) {
              if (typeof data70.current !== "boolean") {
                const err250 = { instancePath: instancePath + "/certifications/" + i14 + "/current", schemaPath: "#/properties/certifications/items/properties/current/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
                if (vErrors === null) {
                  vErrors = [err250];
                } else {
                  vErrors.push(err250);
                }
                errors++;
              }
            }
            if (data70.bullets !== void 0) {
              let data77 = data70.bullets;
              if (Array.isArray(data77)) {
                if (data77.length > 100) {
                  const err251 = { instancePath: instancePath + "/certifications/" + i14 + "/bullets", schemaPath: "#/properties/certifications/items/properties/bullets/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
                  if (vErrors === null) {
                    vErrors = [err251];
                  } else {
                    vErrors.push(err251);
                  }
                  errors++;
                }
                if (data77.length < 0) {
                  const err252 = { instancePath: instancePath + "/certifications/" + i14 + "/bullets", schemaPath: "#/properties/certifications/items/properties/bullets/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
                  if (vErrors === null) {
                    vErrors = [err252];
                  } else {
                    vErrors.push(err252);
                  }
                  errors++;
                }
                const len15 = data77.length;
                for (let i15 = 0; i15 < len15; i15++) {
                  let data78 = data77[i15];
                  if (typeof data78 === "string") {
                    if (func1(data78) > 4e3) {
                      const err253 = { instancePath: instancePath + "/certifications/" + i14 + "/bullets/" + i15, schemaPath: "#/properties/certifications/items/properties/bullets/items/maxLength", keyword: "maxLength", params: { limit: 4e3 }, message: "must NOT have more than 4000 characters" };
                      if (vErrors === null) {
                        vErrors = [err253];
                      } else {
                        vErrors.push(err253);
                      }
                      errors++;
                    }
                    if (func1(data78) < 1) {
                      const err254 = { instancePath: instancePath + "/certifications/" + i14 + "/bullets/" + i15, schemaPath: "#/properties/certifications/items/properties/bullets/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                      if (vErrors === null) {
                        vErrors = [err254];
                      } else {
                        vErrors.push(err254);
                      }
                      errors++;
                    }
                  } else {
                    const err255 = { instancePath: instancePath + "/certifications/" + i14 + "/bullets/" + i15, schemaPath: "#/properties/certifications/items/properties/bullets/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err255];
                    } else {
                      vErrors.push(err255);
                    }
                    errors++;
                  }
                }
              } else {
                const err256 = { instancePath: instancePath + "/certifications/" + i14 + "/bullets", schemaPath: "#/properties/certifications/items/properties/bullets/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                if (vErrors === null) {
                  vErrors = [err256];
                } else {
                  vErrors.push(err256);
                }
                errors++;
              }
            }
            if (data70.keywords !== void 0) {
              let data79 = data70.keywords;
              if (Array.isArray(data79)) {
                if (data79.length > 100) {
                  const err257 = { instancePath: instancePath + "/certifications/" + i14 + "/keywords", schemaPath: "#/properties/certifications/items/properties/keywords/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
                  if (vErrors === null) {
                    vErrors = [err257];
                  } else {
                    vErrors.push(err257);
                  }
                  errors++;
                }
                if (data79.length < 0) {
                  const err258 = { instancePath: instancePath + "/certifications/" + i14 + "/keywords", schemaPath: "#/properties/certifications/items/properties/keywords/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
                  if (vErrors === null) {
                    vErrors = [err258];
                  } else {
                    vErrors.push(err258);
                  }
                  errors++;
                }
                const len16 = data79.length;
                for (let i16 = 0; i16 < len16; i16++) {
                  let data80 = data79[i16];
                  if (typeof data80 === "string") {
                    if (func1(data80) > 100) {
                      const err259 = { instancePath: instancePath + "/certifications/" + i14 + "/keywords/" + i16, schemaPath: "#/properties/certifications/items/properties/keywords/items/maxLength", keyword: "maxLength", params: { limit: 100 }, message: "must NOT have more than 100 characters" };
                      if (vErrors === null) {
                        vErrors = [err259];
                      } else {
                        vErrors.push(err259);
                      }
                      errors++;
                    }
                    if (func1(data80) < 1) {
                      const err260 = { instancePath: instancePath + "/certifications/" + i14 + "/keywords/" + i16, schemaPath: "#/properties/certifications/items/properties/keywords/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                      if (vErrors === null) {
                        vErrors = [err260];
                      } else {
                        vErrors.push(err260);
                      }
                      errors++;
                    }
                  } else {
                    const err261 = { instancePath: instancePath + "/certifications/" + i14 + "/keywords/" + i16, schemaPath: "#/properties/certifications/items/properties/keywords/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err261];
                    } else {
                      vErrors.push(err261);
                    }
                    errors++;
                  }
                }
              } else {
                const err262 = { instancePath: instancePath + "/certifications/" + i14 + "/keywords", schemaPath: "#/properties/certifications/items/properties/keywords/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                if (vErrors === null) {
                  vErrors = [err262];
                } else {
                  vErrors.push(err262);
                }
                errors++;
              }
            }
            if (data70.details !== void 0) {
              let data81 = data70.details;
              if (data81 && typeof data81 == "object" && !Array.isArray(data81)) {
                if (Object.keys(data81).length > 64) {
                  const err263 = { instancePath: instancePath + "/certifications/" + i14 + "/details", schemaPath: "#/properties/certifications/items/properties/details/maxProperties", keyword: "maxProperties", params: { limit: 64 }, message: "must NOT have more than 64 properties" };
                  if (vErrors === null) {
                    vErrors = [err263];
                  } else {
                    vErrors.push(err263);
                  }
                  errors++;
                }
                for (const key16 in data81) {
                  const _errs262 = errors;
                  if (typeof key16 === "string") {
                    if (!pattern7.test(key16)) {
                      const err264 = { instancePath: instancePath + "/certifications/" + i14 + "/details", schemaPath: "#/properties/certifications/items/properties/details/propertyNames/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z][A-Za-z0-9_.-]{0,63}$" }, message: 'must match pattern "^[A-Za-z][A-Za-z0-9_.-]{0,63}$"', propertyName: key16 };
                      if (vErrors === null) {
                        vErrors = [err264];
                      } else {
                        vErrors.push(err264);
                      }
                      errors++;
                    }
                  }
                  var valid67 = _errs262 === errors;
                  if (!valid67) {
                    const err265 = { instancePath: instancePath + "/certifications/" + i14 + "/details", schemaPath: "#/properties/certifications/items/properties/details/propertyNames", keyword: "propertyNames", params: { propertyName: key16 }, message: "property name must be valid" };
                    if (vErrors === null) {
                      vErrors = [err265];
                    } else {
                      vErrors.push(err265);
                    }
                    errors++;
                  }
                }
                for (const key17 in data81) {
                  let data82 = data81[key17];
                  const _errs265 = errors;
                  let valid69 = false;
                  const _errs266 = errors;
                  if (typeof data82 === "string") {
                    if (func1(data82) > 2e3) {
                      const err266 = { instancePath: instancePath + "/certifications/" + i14 + "/details/" + key17.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/certifications/items/properties/details/additionalProperties/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 2e3 }, message: "must NOT have more than 2000 characters" };
                      if (vErrors === null) {
                        vErrors = [err266];
                      } else {
                        vErrors.push(err266);
                      }
                      errors++;
                    }
                    if (func1(data82) < 0) {
                      const err267 = { instancePath: instancePath + "/certifications/" + i14 + "/details/" + key17.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/certifications/items/properties/details/additionalProperties/anyOf/0/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                      if (vErrors === null) {
                        vErrors = [err267];
                      } else {
                        vErrors.push(err267);
                      }
                      errors++;
                    }
                  } else {
                    const err268 = { instancePath: instancePath + "/certifications/" + i14 + "/details/" + key17.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/certifications/items/properties/details/additionalProperties/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err268];
                    } else {
                      vErrors.push(err268);
                    }
                    errors++;
                  }
                  var _valid17 = _errs266 === errors;
                  valid69 = valid69 || _valid17;
                  const _errs268 = errors;
                  if (!(typeof data82 == "number" && isFinite(data82))) {
                    const err269 = { instancePath: instancePath + "/certifications/" + i14 + "/details/" + key17.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/certifications/items/properties/details/additionalProperties/anyOf/1/type", keyword: "type", params: { type: "number" }, message: "must be number" };
                    if (vErrors === null) {
                      vErrors = [err269];
                    } else {
                      vErrors.push(err269);
                    }
                    errors++;
                  }
                  var _valid17 = _errs268 === errors;
                  valid69 = valid69 || _valid17;
                  const _errs270 = errors;
                  if (typeof data82 !== "boolean") {
                    const err270 = { instancePath: instancePath + "/certifications/" + i14 + "/details/" + key17.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/certifications/items/properties/details/additionalProperties/anyOf/2/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
                    if (vErrors === null) {
                      vErrors = [err270];
                    } else {
                      vErrors.push(err270);
                    }
                    errors++;
                  }
                  var _valid17 = _errs270 === errors;
                  valid69 = valid69 || _valid17;
                  const _errs272 = errors;
                  if (data82 !== null) {
                    const err271 = { instancePath: instancePath + "/certifications/" + i14 + "/details/" + key17.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/certifications/items/properties/details/additionalProperties/anyOf/3/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                    if (vErrors === null) {
                      vErrors = [err271];
                    } else {
                      vErrors.push(err271);
                    }
                    errors++;
                  }
                  var _valid17 = _errs272 === errors;
                  valid69 = valid69 || _valid17;
                  if (!valid69) {
                    const err272 = { instancePath: instancePath + "/certifications/" + i14 + "/details/" + key17.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/certifications/items/properties/details/additionalProperties/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                    if (vErrors === null) {
                      vErrors = [err272];
                    } else {
                      vErrors.push(err272);
                    }
                    errors++;
                  } else {
                    errors = _errs265;
                    if (vErrors !== null) {
                      if (_errs265) {
                        vErrors.length = _errs265;
                      } else {
                        vErrors = null;
                      }
                    }
                  }
                }
              } else {
                const err273 = { instancePath: instancePath + "/certifications/" + i14 + "/details", schemaPath: "#/properties/certifications/items/properties/details/type", keyword: "type", params: { type: "object" }, message: "must be object" };
                if (vErrors === null) {
                  vErrors = [err273];
                } else {
                  vErrors.push(err273);
                }
                errors++;
              }
            }
          } else {
            const err274 = { instancePath: instancePath + "/certifications/" + i14, schemaPath: "#/properties/certifications/items/type", keyword: "type", params: { type: "object" }, message: "must be object" };
            if (vErrors === null) {
              vErrors = [err274];
            } else {
              vErrors.push(err274);
            }
            errors++;
          }
        }
      } else {
        const err275 = { instancePath: instancePath + "/certifications", schemaPath: "#/properties/certifications/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err275];
        } else {
          vErrors.push(err275);
        }
        errors++;
      }
    }
    if (data.awards !== void 0) {
      let data83 = data.awards;
      if (Array.isArray(data83)) {
        if (data83.length > 50) {
          const err276 = { instancePath: instancePath + "/awards", schemaPath: "#/properties/awards/maxItems", keyword: "maxItems", params: { limit: 50 }, message: "must NOT have more than 50 items" };
          if (vErrors === null) {
            vErrors = [err276];
          } else {
            vErrors.push(err276);
          }
          errors++;
        }
        if (data83.length < 0) {
          const err277 = { instancePath: instancePath + "/awards", schemaPath: "#/properties/awards/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
          if (vErrors === null) {
            vErrors = [err277];
          } else {
            vErrors.push(err277);
          }
          errors++;
        }
        const len17 = data83.length;
        for (let i17 = 0; i17 < len17; i17++) {
          let data84 = data83[i17];
          if (data84 && typeof data84 == "object" && !Array.isArray(data84)) {
            if (data84.itemId === void 0) {
              const err278 = { instancePath: instancePath + "/awards/" + i17, schemaPath: "#/properties/awards/items/required", keyword: "required", params: { missingProperty: "itemId" }, message: "must have required property 'itemId'" };
              if (vErrors === null) {
                vErrors = [err278];
              } else {
                vErrors.push(err278);
              }
              errors++;
            }
            if (data84.title === void 0) {
              const err279 = { instancePath: instancePath + "/awards/" + i17, schemaPath: "#/properties/awards/items/required", keyword: "required", params: { missingProperty: "title" }, message: "must have required property 'title'" };
              if (vErrors === null) {
                vErrors = [err279];
              } else {
                vErrors.push(err279);
              }
              errors++;
            }
            if (data84.bullets === void 0) {
              const err280 = { instancePath: instancePath + "/awards/" + i17, schemaPath: "#/properties/awards/items/required", keyword: "required", params: { missingProperty: "bullets" }, message: "must have required property 'bullets'" };
              if (vErrors === null) {
                vErrors = [err280];
              } else {
                vErrors.push(err280);
              }
              errors++;
            }
            for (const key18 in data84) {
              if (!func10.call(schema25.properties.awards.items.properties, key18)) {
                const err281 = { instancePath: instancePath + "/awards/" + i17, schemaPath: "#/properties/awards/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key18 }, message: "must NOT have additional properties" };
                if (vErrors === null) {
                  vErrors = [err281];
                } else {
                  vErrors.push(err281);
                }
                errors++;
              }
            }
            if (data84.itemId !== void 0) {
              let data85 = data84.itemId;
              if (typeof data85 === "string") {
                if (!pattern3.test(data85)) {
                  const err282 = { instancePath: instancePath + "/awards/" + i17 + "/itemId", schemaPath: "#/properties/awards/items/properties/itemId/pattern", keyword: "pattern", params: { pattern: "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, message: 'must match pattern "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$"' };
                  if (vErrors === null) {
                    vErrors = [err282];
                  } else {
                    vErrors.push(err282);
                  }
                  errors++;
                }
                if (!formats0.test(data85)) {
                  const err283 = { instancePath: instancePath + "/awards/" + i17 + "/itemId", schemaPath: "#/properties/awards/items/properties/itemId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
                  if (vErrors === null) {
                    vErrors = [err283];
                  } else {
                    vErrors.push(err283);
                  }
                  errors++;
                }
              } else {
                const err284 = { instancePath: instancePath + "/awards/" + i17 + "/itemId", schemaPath: "#/properties/awards/items/properties/itemId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err284];
                } else {
                  vErrors.push(err284);
                }
                errors++;
              }
            }
            if (data84.title !== void 0) {
              let data86 = data84.title;
              if (typeof data86 === "string") {
                if (func1(data86) > 300) {
                  const err285 = { instancePath: instancePath + "/awards/" + i17 + "/title", schemaPath: "#/properties/awards/items/properties/title/maxLength", keyword: "maxLength", params: { limit: 300 }, message: "must NOT have more than 300 characters" };
                  if (vErrors === null) {
                    vErrors = [err285];
                  } else {
                    vErrors.push(err285);
                  }
                  errors++;
                }
                if (func1(data86) < 0) {
                  const err286 = { instancePath: instancePath + "/awards/" + i17 + "/title", schemaPath: "#/properties/awards/items/properties/title/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                  if (vErrors === null) {
                    vErrors = [err286];
                  } else {
                    vErrors.push(err286);
                  }
                  errors++;
                }
              } else {
                const err287 = { instancePath: instancePath + "/awards/" + i17 + "/title", schemaPath: "#/properties/awards/items/properties/title/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err287];
                } else {
                  vErrors.push(err287);
                }
                errors++;
              }
            }
            if (data84.subtitle !== void 0) {
              let data87 = data84.subtitle;
              if (typeof data87 === "string") {
                if (func1(data87) > 300) {
                  const err288 = { instancePath: instancePath + "/awards/" + i17 + "/subtitle", schemaPath: "#/properties/awards/items/properties/subtitle/maxLength", keyword: "maxLength", params: { limit: 300 }, message: "must NOT have more than 300 characters" };
                  if (vErrors === null) {
                    vErrors = [err288];
                  } else {
                    vErrors.push(err288);
                  }
                  errors++;
                }
                if (func1(data87) < 0) {
                  const err289 = { instancePath: instancePath + "/awards/" + i17 + "/subtitle", schemaPath: "#/properties/awards/items/properties/subtitle/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                  if (vErrors === null) {
                    vErrors = [err289];
                  } else {
                    vErrors.push(err289);
                  }
                  errors++;
                }
              } else {
                const err290 = { instancePath: instancePath + "/awards/" + i17 + "/subtitle", schemaPath: "#/properties/awards/items/properties/subtitle/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err290];
                } else {
                  vErrors.push(err290);
                }
                errors++;
              }
            }
            if (data84.startDate !== void 0) {
              let data88 = data84.startDate;
              const _errs286 = errors;
              let valid73 = false;
              const _errs287 = errors;
              if (!validate66(data88, { instancePath: instancePath + "/awards/" + i17 + "/startDate", parentData: data84, parentDataProperty: "startDate", rootData, dynamicAnchors })) {
                vErrors = vErrors === null ? validate66.errors : vErrors.concat(validate66.errors);
                errors = vErrors.length;
              }
              var _valid18 = _errs287 === errors;
              valid73 = valid73 || _valid18;
              const _errs288 = errors;
              if (data88 !== null) {
                const err291 = { instancePath: instancePath + "/awards/" + i17 + "/startDate", schemaPath: "#/properties/awards/items/properties/startDate/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                if (vErrors === null) {
                  vErrors = [err291];
                } else {
                  vErrors.push(err291);
                }
                errors++;
              }
              var _valid18 = _errs288 === errors;
              valid73 = valid73 || _valid18;
              if (!valid73) {
                const err292 = { instancePath: instancePath + "/awards/" + i17 + "/startDate", schemaPath: "#/properties/awards/items/properties/startDate/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                if (vErrors === null) {
                  vErrors = [err292];
                } else {
                  vErrors.push(err292);
                }
                errors++;
              } else {
                errors = _errs286;
                if (vErrors !== null) {
                  if (_errs286) {
                    vErrors.length = _errs286;
                  } else {
                    vErrors = null;
                  }
                }
              }
            }
            if (data84.endDate !== void 0) {
              let data89 = data84.endDate;
              const _errs291 = errors;
              let valid74 = false;
              const _errs292 = errors;
              if (!validate66(data89, { instancePath: instancePath + "/awards/" + i17 + "/endDate", parentData: data84, parentDataProperty: "endDate", rootData, dynamicAnchors })) {
                vErrors = vErrors === null ? validate66.errors : vErrors.concat(validate66.errors);
                errors = vErrors.length;
              }
              var _valid19 = _errs292 === errors;
              valid74 = valid74 || _valid19;
              const _errs293 = errors;
              if (data89 !== null) {
                const err293 = { instancePath: instancePath + "/awards/" + i17 + "/endDate", schemaPath: "#/properties/awards/items/properties/endDate/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                if (vErrors === null) {
                  vErrors = [err293];
                } else {
                  vErrors.push(err293);
                }
                errors++;
              }
              var _valid19 = _errs293 === errors;
              valid74 = valid74 || _valid19;
              if (!valid74) {
                const err294 = { instancePath: instancePath + "/awards/" + i17 + "/endDate", schemaPath: "#/properties/awards/items/properties/endDate/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                if (vErrors === null) {
                  vErrors = [err294];
                } else {
                  vErrors.push(err294);
                }
                errors++;
              } else {
                errors = _errs291;
                if (vErrors !== null) {
                  if (_errs291) {
                    vErrors.length = _errs291;
                  } else {
                    vErrors = null;
                  }
                }
              }
            }
            if (data84.current !== void 0) {
              if (typeof data84.current !== "boolean") {
                const err295 = { instancePath: instancePath + "/awards/" + i17 + "/current", schemaPath: "#/properties/awards/items/properties/current/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
                if (vErrors === null) {
                  vErrors = [err295];
                } else {
                  vErrors.push(err295);
                }
                errors++;
              }
            }
            if (data84.bullets !== void 0) {
              let data91 = data84.bullets;
              if (Array.isArray(data91)) {
                if (data91.length > 100) {
                  const err296 = { instancePath: instancePath + "/awards/" + i17 + "/bullets", schemaPath: "#/properties/awards/items/properties/bullets/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
                  if (vErrors === null) {
                    vErrors = [err296];
                  } else {
                    vErrors.push(err296);
                  }
                  errors++;
                }
                if (data91.length < 0) {
                  const err297 = { instancePath: instancePath + "/awards/" + i17 + "/bullets", schemaPath: "#/properties/awards/items/properties/bullets/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
                  if (vErrors === null) {
                    vErrors = [err297];
                  } else {
                    vErrors.push(err297);
                  }
                  errors++;
                }
                const len18 = data91.length;
                for (let i18 = 0; i18 < len18; i18++) {
                  let data92 = data91[i18];
                  if (typeof data92 === "string") {
                    if (func1(data92) > 4e3) {
                      const err298 = { instancePath: instancePath + "/awards/" + i17 + "/bullets/" + i18, schemaPath: "#/properties/awards/items/properties/bullets/items/maxLength", keyword: "maxLength", params: { limit: 4e3 }, message: "must NOT have more than 4000 characters" };
                      if (vErrors === null) {
                        vErrors = [err298];
                      } else {
                        vErrors.push(err298);
                      }
                      errors++;
                    }
                    if (func1(data92) < 1) {
                      const err299 = { instancePath: instancePath + "/awards/" + i17 + "/bullets/" + i18, schemaPath: "#/properties/awards/items/properties/bullets/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                      if (vErrors === null) {
                        vErrors = [err299];
                      } else {
                        vErrors.push(err299);
                      }
                      errors++;
                    }
                  } else {
                    const err300 = { instancePath: instancePath + "/awards/" + i17 + "/bullets/" + i18, schemaPath: "#/properties/awards/items/properties/bullets/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err300];
                    } else {
                      vErrors.push(err300);
                    }
                    errors++;
                  }
                }
              } else {
                const err301 = { instancePath: instancePath + "/awards/" + i17 + "/bullets", schemaPath: "#/properties/awards/items/properties/bullets/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                if (vErrors === null) {
                  vErrors = [err301];
                } else {
                  vErrors.push(err301);
                }
                errors++;
              }
            }
            if (data84.keywords !== void 0) {
              let data93 = data84.keywords;
              if (Array.isArray(data93)) {
                if (data93.length > 100) {
                  const err302 = { instancePath: instancePath + "/awards/" + i17 + "/keywords", schemaPath: "#/properties/awards/items/properties/keywords/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
                  if (vErrors === null) {
                    vErrors = [err302];
                  } else {
                    vErrors.push(err302);
                  }
                  errors++;
                }
                if (data93.length < 0) {
                  const err303 = { instancePath: instancePath + "/awards/" + i17 + "/keywords", schemaPath: "#/properties/awards/items/properties/keywords/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
                  if (vErrors === null) {
                    vErrors = [err303];
                  } else {
                    vErrors.push(err303);
                  }
                  errors++;
                }
                const len19 = data93.length;
                for (let i19 = 0; i19 < len19; i19++) {
                  let data94 = data93[i19];
                  if (typeof data94 === "string") {
                    if (func1(data94) > 100) {
                      const err304 = { instancePath: instancePath + "/awards/" + i17 + "/keywords/" + i19, schemaPath: "#/properties/awards/items/properties/keywords/items/maxLength", keyword: "maxLength", params: { limit: 100 }, message: "must NOT have more than 100 characters" };
                      if (vErrors === null) {
                        vErrors = [err304];
                      } else {
                        vErrors.push(err304);
                      }
                      errors++;
                    }
                    if (func1(data94) < 1) {
                      const err305 = { instancePath: instancePath + "/awards/" + i17 + "/keywords/" + i19, schemaPath: "#/properties/awards/items/properties/keywords/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                      if (vErrors === null) {
                        vErrors = [err305];
                      } else {
                        vErrors.push(err305);
                      }
                      errors++;
                    }
                  } else {
                    const err306 = { instancePath: instancePath + "/awards/" + i17 + "/keywords/" + i19, schemaPath: "#/properties/awards/items/properties/keywords/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err306];
                    } else {
                      vErrors.push(err306);
                    }
                    errors++;
                  }
                }
              } else {
                const err307 = { instancePath: instancePath + "/awards/" + i17 + "/keywords", schemaPath: "#/properties/awards/items/properties/keywords/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                if (vErrors === null) {
                  vErrors = [err307];
                } else {
                  vErrors.push(err307);
                }
                errors++;
              }
            }
            if (data84.details !== void 0) {
              let data95 = data84.details;
              if (data95 && typeof data95 == "object" && !Array.isArray(data95)) {
                if (Object.keys(data95).length > 64) {
                  const err308 = { instancePath: instancePath + "/awards/" + i17 + "/details", schemaPath: "#/properties/awards/items/properties/details/maxProperties", keyword: "maxProperties", params: { limit: 64 }, message: "must NOT have more than 64 properties" };
                  if (vErrors === null) {
                    vErrors = [err308];
                  } else {
                    vErrors.push(err308);
                  }
                  errors++;
                }
                for (const key19 in data95) {
                  const _errs308 = errors;
                  if (typeof key19 === "string") {
                    if (!pattern7.test(key19)) {
                      const err309 = { instancePath: instancePath + "/awards/" + i17 + "/details", schemaPath: "#/properties/awards/items/properties/details/propertyNames/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z][A-Za-z0-9_.-]{0,63}$" }, message: 'must match pattern "^[A-Za-z][A-Za-z0-9_.-]{0,63}$"', propertyName: key19 };
                      if (vErrors === null) {
                        vErrors = [err309];
                      } else {
                        vErrors.push(err309);
                      }
                      errors++;
                    }
                  }
                  var valid79 = _errs308 === errors;
                  if (!valid79) {
                    const err310 = { instancePath: instancePath + "/awards/" + i17 + "/details", schemaPath: "#/properties/awards/items/properties/details/propertyNames", keyword: "propertyNames", params: { propertyName: key19 }, message: "property name must be valid" };
                    if (vErrors === null) {
                      vErrors = [err310];
                    } else {
                      vErrors.push(err310);
                    }
                    errors++;
                  }
                }
                for (const key20 in data95) {
                  let data96 = data95[key20];
                  const _errs311 = errors;
                  let valid81 = false;
                  const _errs312 = errors;
                  if (typeof data96 === "string") {
                    if (func1(data96) > 2e3) {
                      const err311 = { instancePath: instancePath + "/awards/" + i17 + "/details/" + key20.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/awards/items/properties/details/additionalProperties/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 2e3 }, message: "must NOT have more than 2000 characters" };
                      if (vErrors === null) {
                        vErrors = [err311];
                      } else {
                        vErrors.push(err311);
                      }
                      errors++;
                    }
                    if (func1(data96) < 0) {
                      const err312 = { instancePath: instancePath + "/awards/" + i17 + "/details/" + key20.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/awards/items/properties/details/additionalProperties/anyOf/0/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                      if (vErrors === null) {
                        vErrors = [err312];
                      } else {
                        vErrors.push(err312);
                      }
                      errors++;
                    }
                  } else {
                    const err313 = { instancePath: instancePath + "/awards/" + i17 + "/details/" + key20.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/awards/items/properties/details/additionalProperties/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err313];
                    } else {
                      vErrors.push(err313);
                    }
                    errors++;
                  }
                  var _valid20 = _errs312 === errors;
                  valid81 = valid81 || _valid20;
                  const _errs314 = errors;
                  if (!(typeof data96 == "number" && isFinite(data96))) {
                    const err314 = { instancePath: instancePath + "/awards/" + i17 + "/details/" + key20.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/awards/items/properties/details/additionalProperties/anyOf/1/type", keyword: "type", params: { type: "number" }, message: "must be number" };
                    if (vErrors === null) {
                      vErrors = [err314];
                    } else {
                      vErrors.push(err314);
                    }
                    errors++;
                  }
                  var _valid20 = _errs314 === errors;
                  valid81 = valid81 || _valid20;
                  const _errs316 = errors;
                  if (typeof data96 !== "boolean") {
                    const err315 = { instancePath: instancePath + "/awards/" + i17 + "/details/" + key20.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/awards/items/properties/details/additionalProperties/anyOf/2/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
                    if (vErrors === null) {
                      vErrors = [err315];
                    } else {
                      vErrors.push(err315);
                    }
                    errors++;
                  }
                  var _valid20 = _errs316 === errors;
                  valid81 = valid81 || _valid20;
                  const _errs318 = errors;
                  if (data96 !== null) {
                    const err316 = { instancePath: instancePath + "/awards/" + i17 + "/details/" + key20.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/awards/items/properties/details/additionalProperties/anyOf/3/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                    if (vErrors === null) {
                      vErrors = [err316];
                    } else {
                      vErrors.push(err316);
                    }
                    errors++;
                  }
                  var _valid20 = _errs318 === errors;
                  valid81 = valid81 || _valid20;
                  if (!valid81) {
                    const err317 = { instancePath: instancePath + "/awards/" + i17 + "/details/" + key20.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/awards/items/properties/details/additionalProperties/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                    if (vErrors === null) {
                      vErrors = [err317];
                    } else {
                      vErrors.push(err317);
                    }
                    errors++;
                  } else {
                    errors = _errs311;
                    if (vErrors !== null) {
                      if (_errs311) {
                        vErrors.length = _errs311;
                      } else {
                        vErrors = null;
                      }
                    }
                  }
                }
              } else {
                const err318 = { instancePath: instancePath + "/awards/" + i17 + "/details", schemaPath: "#/properties/awards/items/properties/details/type", keyword: "type", params: { type: "object" }, message: "must be object" };
                if (vErrors === null) {
                  vErrors = [err318];
                } else {
                  vErrors.push(err318);
                }
                errors++;
              }
            }
          } else {
            const err319 = { instancePath: instancePath + "/awards/" + i17, schemaPath: "#/properties/awards/items/type", keyword: "type", params: { type: "object" }, message: "must be object" };
            if (vErrors === null) {
              vErrors = [err319];
            } else {
              vErrors.push(err319);
            }
            errors++;
          }
        }
      } else {
        const err320 = { instancePath: instancePath + "/awards", schemaPath: "#/properties/awards/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err320];
        } else {
          vErrors.push(err320);
        }
        errors++;
      }
    }
    if (data.languages !== void 0) {
      let data97 = data.languages;
      if (Array.isArray(data97)) {
        if (data97.length > 30) {
          const err321 = { instancePath: instancePath + "/languages", schemaPath: "#/properties/languages/maxItems", keyword: "maxItems", params: { limit: 30 }, message: "must NOT have more than 30 items" };
          if (vErrors === null) {
            vErrors = [err321];
          } else {
            vErrors.push(err321);
          }
          errors++;
        }
        if (data97.length < 0) {
          const err322 = { instancePath: instancePath + "/languages", schemaPath: "#/properties/languages/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
          if (vErrors === null) {
            vErrors = [err322];
          } else {
            vErrors.push(err322);
          }
          errors++;
        }
        const len20 = data97.length;
        for (let i20 = 0; i20 < len20; i20++) {
          let data98 = data97[i20];
          if (data98 && typeof data98 == "object" && !Array.isArray(data98)) {
            if (data98.itemId === void 0) {
              const err323 = { instancePath: instancePath + "/languages/" + i20, schemaPath: "#/properties/languages/items/required", keyword: "required", params: { missingProperty: "itemId" }, message: "must have required property 'itemId'" };
              if (vErrors === null) {
                vErrors = [err323];
              } else {
                vErrors.push(err323);
              }
              errors++;
            }
            if (data98.title === void 0) {
              const err324 = { instancePath: instancePath + "/languages/" + i20, schemaPath: "#/properties/languages/items/required", keyword: "required", params: { missingProperty: "title" }, message: "must have required property 'title'" };
              if (vErrors === null) {
                vErrors = [err324];
              } else {
                vErrors.push(err324);
              }
              errors++;
            }
            if (data98.bullets === void 0) {
              const err325 = { instancePath: instancePath + "/languages/" + i20, schemaPath: "#/properties/languages/items/required", keyword: "required", params: { missingProperty: "bullets" }, message: "must have required property 'bullets'" };
              if (vErrors === null) {
                vErrors = [err325];
              } else {
                vErrors.push(err325);
              }
              errors++;
            }
            for (const key21 in data98) {
              if (!func10.call(schema25.properties.languages.items.properties, key21)) {
                const err326 = { instancePath: instancePath + "/languages/" + i20, schemaPath: "#/properties/languages/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key21 }, message: "must NOT have additional properties" };
                if (vErrors === null) {
                  vErrors = [err326];
                } else {
                  vErrors.push(err326);
                }
                errors++;
              }
            }
            if (data98.itemId !== void 0) {
              let data99 = data98.itemId;
              if (typeof data99 === "string") {
                if (!pattern3.test(data99)) {
                  const err327 = { instancePath: instancePath + "/languages/" + i20 + "/itemId", schemaPath: "#/properties/languages/items/properties/itemId/pattern", keyword: "pattern", params: { pattern: "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, message: 'must match pattern "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$"' };
                  if (vErrors === null) {
                    vErrors = [err327];
                  } else {
                    vErrors.push(err327);
                  }
                  errors++;
                }
                if (!formats0.test(data99)) {
                  const err328 = { instancePath: instancePath + "/languages/" + i20 + "/itemId", schemaPath: "#/properties/languages/items/properties/itemId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
                  if (vErrors === null) {
                    vErrors = [err328];
                  } else {
                    vErrors.push(err328);
                  }
                  errors++;
                }
              } else {
                const err329 = { instancePath: instancePath + "/languages/" + i20 + "/itemId", schemaPath: "#/properties/languages/items/properties/itemId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err329];
                } else {
                  vErrors.push(err329);
                }
                errors++;
              }
            }
            if (data98.title !== void 0) {
              let data100 = data98.title;
              if (typeof data100 === "string") {
                if (func1(data100) > 300) {
                  const err330 = { instancePath: instancePath + "/languages/" + i20 + "/title", schemaPath: "#/properties/languages/items/properties/title/maxLength", keyword: "maxLength", params: { limit: 300 }, message: "must NOT have more than 300 characters" };
                  if (vErrors === null) {
                    vErrors = [err330];
                  } else {
                    vErrors.push(err330);
                  }
                  errors++;
                }
                if (func1(data100) < 0) {
                  const err331 = { instancePath: instancePath + "/languages/" + i20 + "/title", schemaPath: "#/properties/languages/items/properties/title/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                  if (vErrors === null) {
                    vErrors = [err331];
                  } else {
                    vErrors.push(err331);
                  }
                  errors++;
                }
              } else {
                const err332 = { instancePath: instancePath + "/languages/" + i20 + "/title", schemaPath: "#/properties/languages/items/properties/title/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err332];
                } else {
                  vErrors.push(err332);
                }
                errors++;
              }
            }
            if (data98.subtitle !== void 0) {
              let data101 = data98.subtitle;
              if (typeof data101 === "string") {
                if (func1(data101) > 300) {
                  const err333 = { instancePath: instancePath + "/languages/" + i20 + "/subtitle", schemaPath: "#/properties/languages/items/properties/subtitle/maxLength", keyword: "maxLength", params: { limit: 300 }, message: "must NOT have more than 300 characters" };
                  if (vErrors === null) {
                    vErrors = [err333];
                  } else {
                    vErrors.push(err333);
                  }
                  errors++;
                }
                if (func1(data101) < 0) {
                  const err334 = { instancePath: instancePath + "/languages/" + i20 + "/subtitle", schemaPath: "#/properties/languages/items/properties/subtitle/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                  if (vErrors === null) {
                    vErrors = [err334];
                  } else {
                    vErrors.push(err334);
                  }
                  errors++;
                }
              } else {
                const err335 = { instancePath: instancePath + "/languages/" + i20 + "/subtitle", schemaPath: "#/properties/languages/items/properties/subtitle/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err335];
                } else {
                  vErrors.push(err335);
                }
                errors++;
              }
            }
            if (data98.startDate !== void 0) {
              let data102 = data98.startDate;
              const _errs332 = errors;
              let valid85 = false;
              const _errs333 = errors;
              if (!validate66(data102, { instancePath: instancePath + "/languages/" + i20 + "/startDate", parentData: data98, parentDataProperty: "startDate", rootData, dynamicAnchors })) {
                vErrors = vErrors === null ? validate66.errors : vErrors.concat(validate66.errors);
                errors = vErrors.length;
              }
              var _valid21 = _errs333 === errors;
              valid85 = valid85 || _valid21;
              const _errs334 = errors;
              if (data102 !== null) {
                const err336 = { instancePath: instancePath + "/languages/" + i20 + "/startDate", schemaPath: "#/properties/languages/items/properties/startDate/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                if (vErrors === null) {
                  vErrors = [err336];
                } else {
                  vErrors.push(err336);
                }
                errors++;
              }
              var _valid21 = _errs334 === errors;
              valid85 = valid85 || _valid21;
              if (!valid85) {
                const err337 = { instancePath: instancePath + "/languages/" + i20 + "/startDate", schemaPath: "#/properties/languages/items/properties/startDate/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                if (vErrors === null) {
                  vErrors = [err337];
                } else {
                  vErrors.push(err337);
                }
                errors++;
              } else {
                errors = _errs332;
                if (vErrors !== null) {
                  if (_errs332) {
                    vErrors.length = _errs332;
                  } else {
                    vErrors = null;
                  }
                }
              }
            }
            if (data98.endDate !== void 0) {
              let data103 = data98.endDate;
              const _errs337 = errors;
              let valid86 = false;
              const _errs338 = errors;
              if (!validate66(data103, { instancePath: instancePath + "/languages/" + i20 + "/endDate", parentData: data98, parentDataProperty: "endDate", rootData, dynamicAnchors })) {
                vErrors = vErrors === null ? validate66.errors : vErrors.concat(validate66.errors);
                errors = vErrors.length;
              }
              var _valid22 = _errs338 === errors;
              valid86 = valid86 || _valid22;
              const _errs339 = errors;
              if (data103 !== null) {
                const err338 = { instancePath: instancePath + "/languages/" + i20 + "/endDate", schemaPath: "#/properties/languages/items/properties/endDate/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                if (vErrors === null) {
                  vErrors = [err338];
                } else {
                  vErrors.push(err338);
                }
                errors++;
              }
              var _valid22 = _errs339 === errors;
              valid86 = valid86 || _valid22;
              if (!valid86) {
                const err339 = { instancePath: instancePath + "/languages/" + i20 + "/endDate", schemaPath: "#/properties/languages/items/properties/endDate/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                if (vErrors === null) {
                  vErrors = [err339];
                } else {
                  vErrors.push(err339);
                }
                errors++;
              } else {
                errors = _errs337;
                if (vErrors !== null) {
                  if (_errs337) {
                    vErrors.length = _errs337;
                  } else {
                    vErrors = null;
                  }
                }
              }
            }
            if (data98.current !== void 0) {
              if (typeof data98.current !== "boolean") {
                const err340 = { instancePath: instancePath + "/languages/" + i20 + "/current", schemaPath: "#/properties/languages/items/properties/current/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
                if (vErrors === null) {
                  vErrors = [err340];
                } else {
                  vErrors.push(err340);
                }
                errors++;
              }
            }
            if (data98.bullets !== void 0) {
              let data105 = data98.bullets;
              if (Array.isArray(data105)) {
                if (data105.length > 100) {
                  const err341 = { instancePath: instancePath + "/languages/" + i20 + "/bullets", schemaPath: "#/properties/languages/items/properties/bullets/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
                  if (vErrors === null) {
                    vErrors = [err341];
                  } else {
                    vErrors.push(err341);
                  }
                  errors++;
                }
                if (data105.length < 0) {
                  const err342 = { instancePath: instancePath + "/languages/" + i20 + "/bullets", schemaPath: "#/properties/languages/items/properties/bullets/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
                  if (vErrors === null) {
                    vErrors = [err342];
                  } else {
                    vErrors.push(err342);
                  }
                  errors++;
                }
                const len21 = data105.length;
                for (let i21 = 0; i21 < len21; i21++) {
                  let data106 = data105[i21];
                  if (typeof data106 === "string") {
                    if (func1(data106) > 4e3) {
                      const err343 = { instancePath: instancePath + "/languages/" + i20 + "/bullets/" + i21, schemaPath: "#/properties/languages/items/properties/bullets/items/maxLength", keyword: "maxLength", params: { limit: 4e3 }, message: "must NOT have more than 4000 characters" };
                      if (vErrors === null) {
                        vErrors = [err343];
                      } else {
                        vErrors.push(err343);
                      }
                      errors++;
                    }
                    if (func1(data106) < 1) {
                      const err344 = { instancePath: instancePath + "/languages/" + i20 + "/bullets/" + i21, schemaPath: "#/properties/languages/items/properties/bullets/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                      if (vErrors === null) {
                        vErrors = [err344];
                      } else {
                        vErrors.push(err344);
                      }
                      errors++;
                    }
                  } else {
                    const err345 = { instancePath: instancePath + "/languages/" + i20 + "/bullets/" + i21, schemaPath: "#/properties/languages/items/properties/bullets/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err345];
                    } else {
                      vErrors.push(err345);
                    }
                    errors++;
                  }
                }
              } else {
                const err346 = { instancePath: instancePath + "/languages/" + i20 + "/bullets", schemaPath: "#/properties/languages/items/properties/bullets/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                if (vErrors === null) {
                  vErrors = [err346];
                } else {
                  vErrors.push(err346);
                }
                errors++;
              }
            }
            if (data98.keywords !== void 0) {
              let data107 = data98.keywords;
              if (Array.isArray(data107)) {
                if (data107.length > 100) {
                  const err347 = { instancePath: instancePath + "/languages/" + i20 + "/keywords", schemaPath: "#/properties/languages/items/properties/keywords/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
                  if (vErrors === null) {
                    vErrors = [err347];
                  } else {
                    vErrors.push(err347);
                  }
                  errors++;
                }
                if (data107.length < 0) {
                  const err348 = { instancePath: instancePath + "/languages/" + i20 + "/keywords", schemaPath: "#/properties/languages/items/properties/keywords/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
                  if (vErrors === null) {
                    vErrors = [err348];
                  } else {
                    vErrors.push(err348);
                  }
                  errors++;
                }
                const len22 = data107.length;
                for (let i22 = 0; i22 < len22; i22++) {
                  let data108 = data107[i22];
                  if (typeof data108 === "string") {
                    if (func1(data108) > 100) {
                      const err349 = { instancePath: instancePath + "/languages/" + i20 + "/keywords/" + i22, schemaPath: "#/properties/languages/items/properties/keywords/items/maxLength", keyword: "maxLength", params: { limit: 100 }, message: "must NOT have more than 100 characters" };
                      if (vErrors === null) {
                        vErrors = [err349];
                      } else {
                        vErrors.push(err349);
                      }
                      errors++;
                    }
                    if (func1(data108) < 1) {
                      const err350 = { instancePath: instancePath + "/languages/" + i20 + "/keywords/" + i22, schemaPath: "#/properties/languages/items/properties/keywords/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                      if (vErrors === null) {
                        vErrors = [err350];
                      } else {
                        vErrors.push(err350);
                      }
                      errors++;
                    }
                  } else {
                    const err351 = { instancePath: instancePath + "/languages/" + i20 + "/keywords/" + i22, schemaPath: "#/properties/languages/items/properties/keywords/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err351];
                    } else {
                      vErrors.push(err351);
                    }
                    errors++;
                  }
                }
              } else {
                const err352 = { instancePath: instancePath + "/languages/" + i20 + "/keywords", schemaPath: "#/properties/languages/items/properties/keywords/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                if (vErrors === null) {
                  vErrors = [err352];
                } else {
                  vErrors.push(err352);
                }
                errors++;
              }
            }
            if (data98.details !== void 0) {
              let data109 = data98.details;
              if (data109 && typeof data109 == "object" && !Array.isArray(data109)) {
                if (Object.keys(data109).length > 64) {
                  const err353 = { instancePath: instancePath + "/languages/" + i20 + "/details", schemaPath: "#/properties/languages/items/properties/details/maxProperties", keyword: "maxProperties", params: { limit: 64 }, message: "must NOT have more than 64 properties" };
                  if (vErrors === null) {
                    vErrors = [err353];
                  } else {
                    vErrors.push(err353);
                  }
                  errors++;
                }
                for (const key22 in data109) {
                  const _errs354 = errors;
                  if (typeof key22 === "string") {
                    if (!pattern7.test(key22)) {
                      const err354 = { instancePath: instancePath + "/languages/" + i20 + "/details", schemaPath: "#/properties/languages/items/properties/details/propertyNames/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z][A-Za-z0-9_.-]{0,63}$" }, message: 'must match pattern "^[A-Za-z][A-Za-z0-9_.-]{0,63}$"', propertyName: key22 };
                      if (vErrors === null) {
                        vErrors = [err354];
                      } else {
                        vErrors.push(err354);
                      }
                      errors++;
                    }
                  }
                  var valid91 = _errs354 === errors;
                  if (!valid91) {
                    const err355 = { instancePath: instancePath + "/languages/" + i20 + "/details", schemaPath: "#/properties/languages/items/properties/details/propertyNames", keyword: "propertyNames", params: { propertyName: key22 }, message: "property name must be valid" };
                    if (vErrors === null) {
                      vErrors = [err355];
                    } else {
                      vErrors.push(err355);
                    }
                    errors++;
                  }
                }
                for (const key23 in data109) {
                  let data110 = data109[key23];
                  const _errs357 = errors;
                  let valid93 = false;
                  const _errs358 = errors;
                  if (typeof data110 === "string") {
                    if (func1(data110) > 2e3) {
                      const err356 = { instancePath: instancePath + "/languages/" + i20 + "/details/" + key23.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/languages/items/properties/details/additionalProperties/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 2e3 }, message: "must NOT have more than 2000 characters" };
                      if (vErrors === null) {
                        vErrors = [err356];
                      } else {
                        vErrors.push(err356);
                      }
                      errors++;
                    }
                    if (func1(data110) < 0) {
                      const err357 = { instancePath: instancePath + "/languages/" + i20 + "/details/" + key23.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/languages/items/properties/details/additionalProperties/anyOf/0/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                      if (vErrors === null) {
                        vErrors = [err357];
                      } else {
                        vErrors.push(err357);
                      }
                      errors++;
                    }
                  } else {
                    const err358 = { instancePath: instancePath + "/languages/" + i20 + "/details/" + key23.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/languages/items/properties/details/additionalProperties/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err358];
                    } else {
                      vErrors.push(err358);
                    }
                    errors++;
                  }
                  var _valid23 = _errs358 === errors;
                  valid93 = valid93 || _valid23;
                  const _errs360 = errors;
                  if (!(typeof data110 == "number" && isFinite(data110))) {
                    const err359 = { instancePath: instancePath + "/languages/" + i20 + "/details/" + key23.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/languages/items/properties/details/additionalProperties/anyOf/1/type", keyword: "type", params: { type: "number" }, message: "must be number" };
                    if (vErrors === null) {
                      vErrors = [err359];
                    } else {
                      vErrors.push(err359);
                    }
                    errors++;
                  }
                  var _valid23 = _errs360 === errors;
                  valid93 = valid93 || _valid23;
                  const _errs362 = errors;
                  if (typeof data110 !== "boolean") {
                    const err360 = { instancePath: instancePath + "/languages/" + i20 + "/details/" + key23.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/languages/items/properties/details/additionalProperties/anyOf/2/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
                    if (vErrors === null) {
                      vErrors = [err360];
                    } else {
                      vErrors.push(err360);
                    }
                    errors++;
                  }
                  var _valid23 = _errs362 === errors;
                  valid93 = valid93 || _valid23;
                  const _errs364 = errors;
                  if (data110 !== null) {
                    const err361 = { instancePath: instancePath + "/languages/" + i20 + "/details/" + key23.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/languages/items/properties/details/additionalProperties/anyOf/3/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                    if (vErrors === null) {
                      vErrors = [err361];
                    } else {
                      vErrors.push(err361);
                    }
                    errors++;
                  }
                  var _valid23 = _errs364 === errors;
                  valid93 = valid93 || _valid23;
                  if (!valid93) {
                    const err362 = { instancePath: instancePath + "/languages/" + i20 + "/details/" + key23.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/languages/items/properties/details/additionalProperties/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                    if (vErrors === null) {
                      vErrors = [err362];
                    } else {
                      vErrors.push(err362);
                    }
                    errors++;
                  } else {
                    errors = _errs357;
                    if (vErrors !== null) {
                      if (_errs357) {
                        vErrors.length = _errs357;
                      } else {
                        vErrors = null;
                      }
                    }
                  }
                }
              } else {
                const err363 = { instancePath: instancePath + "/languages/" + i20 + "/details", schemaPath: "#/properties/languages/items/properties/details/type", keyword: "type", params: { type: "object" }, message: "must be object" };
                if (vErrors === null) {
                  vErrors = [err363];
                } else {
                  vErrors.push(err363);
                }
                errors++;
              }
            }
          } else {
            const err364 = { instancePath: instancePath + "/languages/" + i20, schemaPath: "#/properties/languages/items/type", keyword: "type", params: { type: "object" }, message: "must be object" };
            if (vErrors === null) {
              vErrors = [err364];
            } else {
              vErrors.push(err364);
            }
            errors++;
          }
        }
      } else {
        const err365 = { instancePath: instancePath + "/languages", schemaPath: "#/properties/languages/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err365];
        } else {
          vErrors.push(err365);
        }
        errors++;
      }
    }
    if (data.customSections !== void 0) {
      let data111 = data.customSections;
      if (Array.isArray(data111)) {
        if (data111.length > 30) {
          const err366 = { instancePath: instancePath + "/customSections", schemaPath: "#/properties/customSections/maxItems", keyword: "maxItems", params: { limit: 30 }, message: "must NOT have more than 30 items" };
          if (vErrors === null) {
            vErrors = [err366];
          } else {
            vErrors.push(err366);
          }
          errors++;
        }
        if (data111.length < 0) {
          const err367 = { instancePath: instancePath + "/customSections", schemaPath: "#/properties/customSections/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
          if (vErrors === null) {
            vErrors = [err367];
          } else {
            vErrors.push(err367);
          }
          errors++;
        }
        const len23 = data111.length;
        for (let i23 = 0; i23 < len23; i23++) {
          let data112 = data111[i23];
          if (data112 && typeof data112 == "object" && !Array.isArray(data112)) {
            if (data112.sectionId === void 0) {
              const err368 = { instancePath: instancePath + "/customSections/" + i23, schemaPath: "#/properties/customSections/items/required", keyword: "required", params: { missingProperty: "sectionId" }, message: "must have required property 'sectionId'" };
              if (vErrors === null) {
                vErrors = [err368];
              } else {
                vErrors.push(err368);
              }
              errors++;
            }
            if (data112.title === void 0) {
              const err369 = { instancePath: instancePath + "/customSections/" + i23, schemaPath: "#/properties/customSections/items/required", keyword: "required", params: { missingProperty: "title" }, message: "must have required property 'title'" };
              if (vErrors === null) {
                vErrors = [err369];
              } else {
                vErrors.push(err369);
              }
              errors++;
            }
            if (data112.items === void 0) {
              const err370 = { instancePath: instancePath + "/customSections/" + i23, schemaPath: "#/properties/customSections/items/required", keyword: "required", params: { missingProperty: "items" }, message: "must have required property 'items'" };
              if (vErrors === null) {
                vErrors = [err370];
              } else {
                vErrors.push(err370);
              }
              errors++;
            }
            for (const key24 in data112) {
              if (!(key24 === "sectionId" || key24 === "title" || key24 === "items")) {
                const err371 = { instancePath: instancePath + "/customSections/" + i23, schemaPath: "#/properties/customSections/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key24 }, message: "must NOT have additional properties" };
                if (vErrors === null) {
                  vErrors = [err371];
                } else {
                  vErrors.push(err371);
                }
                errors++;
              }
            }
            if (data112.sectionId !== void 0) {
              let data113 = data112.sectionId;
              if (typeof data113 === "string") {
                if (!pattern3.test(data113)) {
                  const err372 = { instancePath: instancePath + "/customSections/" + i23 + "/sectionId", schemaPath: "#/properties/customSections/items/properties/sectionId/pattern", keyword: "pattern", params: { pattern: "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, message: 'must match pattern "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$"' };
                  if (vErrors === null) {
                    vErrors = [err372];
                  } else {
                    vErrors.push(err372);
                  }
                  errors++;
                }
                if (!formats0.test(data113)) {
                  const err373 = { instancePath: instancePath + "/customSections/" + i23 + "/sectionId", schemaPath: "#/properties/customSections/items/properties/sectionId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
                  if (vErrors === null) {
                    vErrors = [err373];
                  } else {
                    vErrors.push(err373);
                  }
                  errors++;
                }
              } else {
                const err374 = { instancePath: instancePath + "/customSections/" + i23 + "/sectionId", schemaPath: "#/properties/customSections/items/properties/sectionId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err374];
                } else {
                  vErrors.push(err374);
                }
                errors++;
              }
            }
            if (data112.title !== void 0) {
              let data114 = data112.title;
              if (typeof data114 === "string") {
                if (func1(data114) > 100) {
                  const err375 = { instancePath: instancePath + "/customSections/" + i23 + "/title", schemaPath: "#/properties/customSections/items/properties/title/maxLength", keyword: "maxLength", params: { limit: 100 }, message: "must NOT have more than 100 characters" };
                  if (vErrors === null) {
                    vErrors = [err375];
                  } else {
                    vErrors.push(err375);
                  }
                  errors++;
                }
                if (func1(data114) < 1) {
                  const err376 = { instancePath: instancePath + "/customSections/" + i23 + "/title", schemaPath: "#/properties/customSections/items/properties/title/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                  if (vErrors === null) {
                    vErrors = [err376];
                  } else {
                    vErrors.push(err376);
                  }
                  errors++;
                }
              } else {
                const err377 = { instancePath: instancePath + "/customSections/" + i23 + "/title", schemaPath: "#/properties/customSections/items/properties/title/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err377];
                } else {
                  vErrors.push(err377);
                }
                errors++;
              }
            }
            if (data112.items !== void 0) {
              let data115 = data112.items;
              if (Array.isArray(data115)) {
                if (data115.length > 100) {
                  const err378 = { instancePath: instancePath + "/customSections/" + i23 + "/items", schemaPath: "#/properties/customSections/items/properties/items/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
                  if (vErrors === null) {
                    vErrors = [err378];
                  } else {
                    vErrors.push(err378);
                  }
                  errors++;
                }
                if (data115.length < 0) {
                  const err379 = { instancePath: instancePath + "/customSections/" + i23 + "/items", schemaPath: "#/properties/customSections/items/properties/items/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
                  if (vErrors === null) {
                    vErrors = [err379];
                  } else {
                    vErrors.push(err379);
                  }
                  errors++;
                }
                const len24 = data115.length;
                for (let i24 = 0; i24 < len24; i24++) {
                  let data116 = data115[i24];
                  if (data116 && typeof data116 == "object" && !Array.isArray(data116)) {
                    if (data116.itemId === void 0) {
                      const err380 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24, schemaPath: "#/properties/customSections/items/properties/items/items/required", keyword: "required", params: { missingProperty: "itemId" }, message: "must have required property 'itemId'" };
                      if (vErrors === null) {
                        vErrors = [err380];
                      } else {
                        vErrors.push(err380);
                      }
                      errors++;
                    }
                    if (data116.title === void 0) {
                      const err381 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24, schemaPath: "#/properties/customSections/items/properties/items/items/required", keyword: "required", params: { missingProperty: "title" }, message: "must have required property 'title'" };
                      if (vErrors === null) {
                        vErrors = [err381];
                      } else {
                        vErrors.push(err381);
                      }
                      errors++;
                    }
                    if (data116.bullets === void 0) {
                      const err382 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24, schemaPath: "#/properties/customSections/items/properties/items/items/required", keyword: "required", params: { missingProperty: "bullets" }, message: "must have required property 'bullets'" };
                      if (vErrors === null) {
                        vErrors = [err382];
                      } else {
                        vErrors.push(err382);
                      }
                      errors++;
                    }
                    for (const key25 in data116) {
                      if (!func10.call(schema25.properties.customSections.items.properties.items.items.properties, key25)) {
                        const err383 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24, schemaPath: "#/properties/customSections/items/properties/items/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key25 }, message: "must NOT have additional properties" };
                        if (vErrors === null) {
                          vErrors = [err383];
                        } else {
                          vErrors.push(err383);
                        }
                        errors++;
                      }
                    }
                    if (data116.itemId !== void 0) {
                      let data117 = data116.itemId;
                      if (typeof data117 === "string") {
                        if (!pattern3.test(data117)) {
                          const err384 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/itemId", schemaPath: "#/properties/customSections/items/properties/items/items/properties/itemId/pattern", keyword: "pattern", params: { pattern: "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, message: 'must match pattern "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$"' };
                          if (vErrors === null) {
                            vErrors = [err384];
                          } else {
                            vErrors.push(err384);
                          }
                          errors++;
                        }
                        if (!formats0.test(data117)) {
                          const err385 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/itemId", schemaPath: "#/properties/customSections/items/properties/items/items/properties/itemId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
                          if (vErrors === null) {
                            vErrors = [err385];
                          } else {
                            vErrors.push(err385);
                          }
                          errors++;
                        }
                      } else {
                        const err386 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/itemId", schemaPath: "#/properties/customSections/items/properties/items/items/properties/itemId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                        if (vErrors === null) {
                          vErrors = [err386];
                        } else {
                          vErrors.push(err386);
                        }
                        errors++;
                      }
                    }
                    if (data116.title !== void 0) {
                      let data118 = data116.title;
                      if (typeof data118 === "string") {
                        if (func1(data118) > 300) {
                          const err387 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/title", schemaPath: "#/properties/customSections/items/properties/items/items/properties/title/maxLength", keyword: "maxLength", params: { limit: 300 }, message: "must NOT have more than 300 characters" };
                          if (vErrors === null) {
                            vErrors = [err387];
                          } else {
                            vErrors.push(err387);
                          }
                          errors++;
                        }
                        if (func1(data118) < 0) {
                          const err388 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/title", schemaPath: "#/properties/customSections/items/properties/items/items/properties/title/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                          if (vErrors === null) {
                            vErrors = [err388];
                          } else {
                            vErrors.push(err388);
                          }
                          errors++;
                        }
                      } else {
                        const err389 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/title", schemaPath: "#/properties/customSections/items/properties/items/items/properties/title/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                        if (vErrors === null) {
                          vErrors = [err389];
                        } else {
                          vErrors.push(err389);
                        }
                        errors++;
                      }
                    }
                    if (data116.subtitle !== void 0) {
                      let data119 = data116.subtitle;
                      if (typeof data119 === "string") {
                        if (func1(data119) > 300) {
                          const err390 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/subtitle", schemaPath: "#/properties/customSections/items/properties/items/items/properties/subtitle/maxLength", keyword: "maxLength", params: { limit: 300 }, message: "must NOT have more than 300 characters" };
                          if (vErrors === null) {
                            vErrors = [err390];
                          } else {
                            vErrors.push(err390);
                          }
                          errors++;
                        }
                        if (func1(data119) < 0) {
                          const err391 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/subtitle", schemaPath: "#/properties/customSections/items/properties/items/items/properties/subtitle/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                          if (vErrors === null) {
                            vErrors = [err391];
                          } else {
                            vErrors.push(err391);
                          }
                          errors++;
                        }
                      } else {
                        const err392 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/subtitle", schemaPath: "#/properties/customSections/items/properties/items/items/properties/subtitle/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                        if (vErrors === null) {
                          vErrors = [err392];
                        } else {
                          vErrors.push(err392);
                        }
                        errors++;
                      }
                    }
                    if (data116.startDate !== void 0) {
                      let data120 = data116.startDate;
                      const _errs387 = errors;
                      let valid100 = false;
                      const _errs388 = errors;
                      if (!validate66(data120, { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/startDate", parentData: data116, parentDataProperty: "startDate", rootData, dynamicAnchors })) {
                        vErrors = vErrors === null ? validate66.errors : vErrors.concat(validate66.errors);
                        errors = vErrors.length;
                      }
                      var _valid24 = _errs388 === errors;
                      valid100 = valid100 || _valid24;
                      const _errs389 = errors;
                      if (data120 !== null) {
                        const err393 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/startDate", schemaPath: "#/properties/customSections/items/properties/items/items/properties/startDate/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                        if (vErrors === null) {
                          vErrors = [err393];
                        } else {
                          vErrors.push(err393);
                        }
                        errors++;
                      }
                      var _valid24 = _errs389 === errors;
                      valid100 = valid100 || _valid24;
                      if (!valid100) {
                        const err394 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/startDate", schemaPath: "#/properties/customSections/items/properties/items/items/properties/startDate/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                        if (vErrors === null) {
                          vErrors = [err394];
                        } else {
                          vErrors.push(err394);
                        }
                        errors++;
                      } else {
                        errors = _errs387;
                        if (vErrors !== null) {
                          if (_errs387) {
                            vErrors.length = _errs387;
                          } else {
                            vErrors = null;
                          }
                        }
                      }
                    }
                    if (data116.endDate !== void 0) {
                      let data121 = data116.endDate;
                      const _errs392 = errors;
                      let valid101 = false;
                      const _errs393 = errors;
                      if (!validate66(data121, { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/endDate", parentData: data116, parentDataProperty: "endDate", rootData, dynamicAnchors })) {
                        vErrors = vErrors === null ? validate66.errors : vErrors.concat(validate66.errors);
                        errors = vErrors.length;
                      }
                      var _valid25 = _errs393 === errors;
                      valid101 = valid101 || _valid25;
                      const _errs394 = errors;
                      if (data121 !== null) {
                        const err395 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/endDate", schemaPath: "#/properties/customSections/items/properties/items/items/properties/endDate/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                        if (vErrors === null) {
                          vErrors = [err395];
                        } else {
                          vErrors.push(err395);
                        }
                        errors++;
                      }
                      var _valid25 = _errs394 === errors;
                      valid101 = valid101 || _valid25;
                      if (!valid101) {
                        const err396 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/endDate", schemaPath: "#/properties/customSections/items/properties/items/items/properties/endDate/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                        if (vErrors === null) {
                          vErrors = [err396];
                        } else {
                          vErrors.push(err396);
                        }
                        errors++;
                      } else {
                        errors = _errs392;
                        if (vErrors !== null) {
                          if (_errs392) {
                            vErrors.length = _errs392;
                          } else {
                            vErrors = null;
                          }
                        }
                      }
                    }
                    if (data116.current !== void 0) {
                      if (typeof data116.current !== "boolean") {
                        const err397 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/current", schemaPath: "#/properties/customSections/items/properties/items/items/properties/current/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
                        if (vErrors === null) {
                          vErrors = [err397];
                        } else {
                          vErrors.push(err397);
                        }
                        errors++;
                      }
                    }
                    if (data116.bullets !== void 0) {
                      let data123 = data116.bullets;
                      if (Array.isArray(data123)) {
                        if (data123.length > 100) {
                          const err398 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/bullets", schemaPath: "#/properties/customSections/items/properties/items/items/properties/bullets/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
                          if (vErrors === null) {
                            vErrors = [err398];
                          } else {
                            vErrors.push(err398);
                          }
                          errors++;
                        }
                        if (data123.length < 0) {
                          const err399 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/bullets", schemaPath: "#/properties/customSections/items/properties/items/items/properties/bullets/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
                          if (vErrors === null) {
                            vErrors = [err399];
                          } else {
                            vErrors.push(err399);
                          }
                          errors++;
                        }
                        const len25 = data123.length;
                        for (let i25 = 0; i25 < len25; i25++) {
                          let data124 = data123[i25];
                          if (typeof data124 === "string") {
                            if (func1(data124) > 4e3) {
                              const err400 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/bullets/" + i25, schemaPath: "#/properties/customSections/items/properties/items/items/properties/bullets/items/maxLength", keyword: "maxLength", params: { limit: 4e3 }, message: "must NOT have more than 4000 characters" };
                              if (vErrors === null) {
                                vErrors = [err400];
                              } else {
                                vErrors.push(err400);
                              }
                              errors++;
                            }
                            if (func1(data124) < 1) {
                              const err401 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/bullets/" + i25, schemaPath: "#/properties/customSections/items/properties/items/items/properties/bullets/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                              if (vErrors === null) {
                                vErrors = [err401];
                              } else {
                                vErrors.push(err401);
                              }
                              errors++;
                            }
                          } else {
                            const err402 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/bullets/" + i25, schemaPath: "#/properties/customSections/items/properties/items/items/properties/bullets/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                            if (vErrors === null) {
                              vErrors = [err402];
                            } else {
                              vErrors.push(err402);
                            }
                            errors++;
                          }
                        }
                      } else {
                        const err403 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/bullets", schemaPath: "#/properties/customSections/items/properties/items/items/properties/bullets/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                        if (vErrors === null) {
                          vErrors = [err403];
                        } else {
                          vErrors.push(err403);
                        }
                        errors++;
                      }
                    }
                    if (data116.keywords !== void 0) {
                      let data125 = data116.keywords;
                      if (Array.isArray(data125)) {
                        if (data125.length > 100) {
                          const err404 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/keywords", schemaPath: "#/properties/customSections/items/properties/items/items/properties/keywords/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
                          if (vErrors === null) {
                            vErrors = [err404];
                          } else {
                            vErrors.push(err404);
                          }
                          errors++;
                        }
                        if (data125.length < 0) {
                          const err405 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/keywords", schemaPath: "#/properties/customSections/items/properties/items/items/properties/keywords/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
                          if (vErrors === null) {
                            vErrors = [err405];
                          } else {
                            vErrors.push(err405);
                          }
                          errors++;
                        }
                        const len26 = data125.length;
                        for (let i26 = 0; i26 < len26; i26++) {
                          let data126 = data125[i26];
                          if (typeof data126 === "string") {
                            if (func1(data126) > 100) {
                              const err406 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/keywords/" + i26, schemaPath: "#/properties/customSections/items/properties/items/items/properties/keywords/items/maxLength", keyword: "maxLength", params: { limit: 100 }, message: "must NOT have more than 100 characters" };
                              if (vErrors === null) {
                                vErrors = [err406];
                              } else {
                                vErrors.push(err406);
                              }
                              errors++;
                            }
                            if (func1(data126) < 1) {
                              const err407 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/keywords/" + i26, schemaPath: "#/properties/customSections/items/properties/items/items/properties/keywords/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                              if (vErrors === null) {
                                vErrors = [err407];
                              } else {
                                vErrors.push(err407);
                              }
                              errors++;
                            }
                          } else {
                            const err408 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/keywords/" + i26, schemaPath: "#/properties/customSections/items/properties/items/items/properties/keywords/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                            if (vErrors === null) {
                              vErrors = [err408];
                            } else {
                              vErrors.push(err408);
                            }
                            errors++;
                          }
                        }
                      } else {
                        const err409 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/keywords", schemaPath: "#/properties/customSections/items/properties/items/items/properties/keywords/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                        if (vErrors === null) {
                          vErrors = [err409];
                        } else {
                          vErrors.push(err409);
                        }
                        errors++;
                      }
                    }
                    if (data116.details !== void 0) {
                      let data127 = data116.details;
                      if (data127 && typeof data127 == "object" && !Array.isArray(data127)) {
                        if (Object.keys(data127).length > 64) {
                          const err410 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/details", schemaPath: "#/properties/customSections/items/properties/items/items/properties/details/maxProperties", keyword: "maxProperties", params: { limit: 64 }, message: "must NOT have more than 64 properties" };
                          if (vErrors === null) {
                            vErrors = [err410];
                          } else {
                            vErrors.push(err410);
                          }
                          errors++;
                        }
                        for (const key26 in data127) {
                          const _errs409 = errors;
                          if (typeof key26 === "string") {
                            if (!pattern7.test(key26)) {
                              const err411 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/details", schemaPath: "#/properties/customSections/items/properties/items/items/properties/details/propertyNames/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z][A-Za-z0-9_.-]{0,63}$" }, message: 'must match pattern "^[A-Za-z][A-Za-z0-9_.-]{0,63}$"', propertyName: key26 };
                              if (vErrors === null) {
                                vErrors = [err411];
                              } else {
                                vErrors.push(err411);
                              }
                              errors++;
                            }
                          }
                          var valid106 = _errs409 === errors;
                          if (!valid106) {
                            const err412 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/details", schemaPath: "#/properties/customSections/items/properties/items/items/properties/details/propertyNames", keyword: "propertyNames", params: { propertyName: key26 }, message: "property name must be valid" };
                            if (vErrors === null) {
                              vErrors = [err412];
                            } else {
                              vErrors.push(err412);
                            }
                            errors++;
                          }
                        }
                        for (const key27 in data127) {
                          let data128 = data127[key27];
                          const _errs412 = errors;
                          let valid108 = false;
                          const _errs413 = errors;
                          if (typeof data128 === "string") {
                            if (func1(data128) > 2e3) {
                              const err413 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/details/" + key27.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/customSections/items/properties/items/items/properties/details/additionalProperties/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 2e3 }, message: "must NOT have more than 2000 characters" };
                              if (vErrors === null) {
                                vErrors = [err413];
                              } else {
                                vErrors.push(err413);
                              }
                              errors++;
                            }
                            if (func1(data128) < 0) {
                              const err414 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/details/" + key27.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/customSections/items/properties/items/items/properties/details/additionalProperties/anyOf/0/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
                              if (vErrors === null) {
                                vErrors = [err414];
                              } else {
                                vErrors.push(err414);
                              }
                              errors++;
                            }
                          } else {
                            const err415 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/details/" + key27.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/customSections/items/properties/items/items/properties/details/additionalProperties/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                            if (vErrors === null) {
                              vErrors = [err415];
                            } else {
                              vErrors.push(err415);
                            }
                            errors++;
                          }
                          var _valid26 = _errs413 === errors;
                          valid108 = valid108 || _valid26;
                          const _errs415 = errors;
                          if (!(typeof data128 == "number" && isFinite(data128))) {
                            const err416 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/details/" + key27.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/customSections/items/properties/items/items/properties/details/additionalProperties/anyOf/1/type", keyword: "type", params: { type: "number" }, message: "must be number" };
                            if (vErrors === null) {
                              vErrors = [err416];
                            } else {
                              vErrors.push(err416);
                            }
                            errors++;
                          }
                          var _valid26 = _errs415 === errors;
                          valid108 = valid108 || _valid26;
                          const _errs417 = errors;
                          if (typeof data128 !== "boolean") {
                            const err417 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/details/" + key27.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/customSections/items/properties/items/items/properties/details/additionalProperties/anyOf/2/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
                            if (vErrors === null) {
                              vErrors = [err417];
                            } else {
                              vErrors.push(err417);
                            }
                            errors++;
                          }
                          var _valid26 = _errs417 === errors;
                          valid108 = valid108 || _valid26;
                          const _errs419 = errors;
                          if (data128 !== null) {
                            const err418 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/details/" + key27.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/customSections/items/properties/items/items/properties/details/additionalProperties/anyOf/3/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                            if (vErrors === null) {
                              vErrors = [err418];
                            } else {
                              vErrors.push(err418);
                            }
                            errors++;
                          }
                          var _valid26 = _errs419 === errors;
                          valid108 = valid108 || _valid26;
                          if (!valid108) {
                            const err419 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/details/" + key27.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/customSections/items/properties/items/items/properties/details/additionalProperties/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                            if (vErrors === null) {
                              vErrors = [err419];
                            } else {
                              vErrors.push(err419);
                            }
                            errors++;
                          } else {
                            errors = _errs412;
                            if (vErrors !== null) {
                              if (_errs412) {
                                vErrors.length = _errs412;
                              } else {
                                vErrors = null;
                              }
                            }
                          }
                        }
                      } else {
                        const err420 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24 + "/details", schemaPath: "#/properties/customSections/items/properties/items/items/properties/details/type", keyword: "type", params: { type: "object" }, message: "must be object" };
                        if (vErrors === null) {
                          vErrors = [err420];
                        } else {
                          vErrors.push(err420);
                        }
                        errors++;
                      }
                    }
                  } else {
                    const err421 = { instancePath: instancePath + "/customSections/" + i23 + "/items/" + i24, schemaPath: "#/properties/customSections/items/properties/items/items/type", keyword: "type", params: { type: "object" }, message: "must be object" };
                    if (vErrors === null) {
                      vErrors = [err421];
                    } else {
                      vErrors.push(err421);
                    }
                    errors++;
                  }
                }
              } else {
                const err422 = { instancePath: instancePath + "/customSections/" + i23 + "/items", schemaPath: "#/properties/customSections/items/properties/items/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                if (vErrors === null) {
                  vErrors = [err422];
                } else {
                  vErrors.push(err422);
                }
                errors++;
              }
            }
          } else {
            const err423 = { instancePath: instancePath + "/customSections/" + i23, schemaPath: "#/properties/customSections/items/type", keyword: "type", params: { type: "object" }, message: "must be object" };
            if (vErrors === null) {
              vErrors = [err423];
            } else {
              vErrors.push(err423);
            }
            errors++;
          }
        }
      } else {
        const err424 = { instancePath: instancePath + "/customSections", schemaPath: "#/properties/customSections/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err424];
        } else {
          vErrors.push(err424);
        }
        errors++;
      }
    }
  } else {
    const err425 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err425];
    } else {
      vErrors.push(err425);
    }
    errors++;
  }
  validate65.errors = vErrors;
  return errors === 0;
}
validate65.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
var schema27 = { "$schema": "https://json-schema.org/draft/2020-12/schema", "$id": "https://schemas.jdlens.local/v2/EvidenceRef.schema.json", "title": "EvidenceRef", "type": "object", "additionalProperties": false, "properties": { "entityType": { "enum": ["resume", "resumeVariant", "jd", "application", "question", "selfIntro", "interviewTurn", "sourceText", "unknown"] }, "entityId": { "type": "string", "format": "uuid", "pattern": "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, "itemId": { "anyOf": [{ "type": "string", "format": "uuid", "pattern": "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, { "type": "null" }] }, "fieldPath": { "type": "string", "pattern": "^(?:/(?:[^~/]|~0|~1)*)*$", "maxLength": 500 }, "quote": { "anyOf": [{ "type": "string", "minLength": 0, "maxLength": 1e3 }, { "type": "null" }] }, "range": { "anyOf": [{ "type": "object", "additionalProperties": false, "properties": { "start": { "type": "integer", "minimum": 0 }, "end": { "type": "integer", "minimum": 0 }, "unit": { "const": "unicodeCodePoint" } }, "required": ["start", "end", "unit"] }, { "type": "null" }] } }, "required": ["entityType", "entityId", "fieldPath"], "anyOf": [{ "properties": { "quote": {} }, "required": ["quote"] }, { "properties": { "range": {} }, "required": ["range"] }], "x-jdlens-contract-version": "2.0.0", "x-jdlens-source-hashes": { "PRD-V2.0-P00.md": "63c3427facf171566e2d25106fff872b3dbbacf61c7a921d7185b961438b89e7", "TRD-Backend-V2.0.md": "1e61f79e087a749b151984e58fd3b8d52bb31dc17923c7ecbd44f15e1f76dc7e", "TRD-Frontend-V2.0.md": "f5de378814cb4095a5a52af416ba7b93cd33ee66eab6c818d7f5bd1de9041cbc", "M0-Frontend-Contract-Review.md": "3dc110801a9c26af036d5a839d60c39be7bfd0a8a7d6a120f910038e622f6684", "M0-Frontend-Contract-Candidate-Review.md": "8bc89218a3a83d258b9db8d507c7a9cac82ba9bcce9490723b6fb96ee5668846", "M0-Frontend-Contract-Delta-Review.md": "539c800a7ef870537797ec9e9e4718fbbb77010779e32e3d4c482990a8ad2375" } };
function validate84(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  ;
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate84.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  const _errs1 = errors;
  let valid0 = false;
  const _errs2 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.quote === void 0) {
      const err0 = { instancePath, schemaPath: "#/anyOf/0/required", keyword: "required", params: { missingProperty: "quote" }, message: "must have required property 'quote'" };
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
  }
  var _valid0 = _errs2 === errors;
  valid0 = valid0 || _valid0;
  if (_valid0) {
    var props0 = {};
    props0.quote = true;
  }
  const _errs3 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.range === void 0) {
      const err1 = { instancePath, schemaPath: "#/anyOf/1/required", keyword: "required", params: { missingProperty: "range" }, message: "must have required property 'range'" };
      if (vErrors === null) {
        vErrors = [err1];
      } else {
        vErrors.push(err1);
      }
      errors++;
    }
  }
  var _valid0 = _errs3 === errors;
  valid0 = valid0 || _valid0;
  if (_valid0) {
    if (props0 !== true) {
      props0 = props0 || {};
      props0.range = true;
    }
  }
  if (!valid0) {
    const err2 = { instancePath, schemaPath: "#/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
    if (vErrors === null) {
      vErrors = [err2];
    } else {
      vErrors.push(err2);
    }
    errors++;
  } else {
    errors = _errs1;
    if (vErrors !== null) {
      if (_errs1) {
        vErrors.length = _errs1;
      } else {
        vErrors = null;
      }
    }
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.entityType === void 0) {
      const err3 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "entityType" }, message: "must have required property 'entityType'" };
      if (vErrors === null) {
        vErrors = [err3];
      } else {
        vErrors.push(err3);
      }
      errors++;
    }
    if (data.entityId === void 0) {
      const err4 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "entityId" }, message: "must have required property 'entityId'" };
      if (vErrors === null) {
        vErrors = [err4];
      } else {
        vErrors.push(err4);
      }
      errors++;
    }
    if (data.fieldPath === void 0) {
      const err5 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "fieldPath" }, message: "must have required property 'fieldPath'" };
      if (vErrors === null) {
        vErrors = [err5];
      } else {
        vErrors.push(err5);
      }
      errors++;
    }
    for (const key0 in data) {
      if (!(key0 === "entityType" || key0 === "entityId" || key0 === "itemId" || key0 === "fieldPath" || key0 === "quote" || key0 === "range")) {
        const err6 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err6];
        } else {
          vErrors.push(err6);
        }
        errors++;
      }
    }
    if (data.entityType !== void 0) {
      let data0 = data.entityType;
      if (!(data0 === "resume" || data0 === "resumeVariant" || data0 === "jd" || data0 === "application" || data0 === "question" || data0 === "selfIntro" || data0 === "interviewTurn" || data0 === "sourceText" || data0 === "unknown")) {
        const err7 = { instancePath: instancePath + "/entityType", schemaPath: "#/properties/entityType/enum", keyword: "enum", params: { allowedValues: schema27.properties.entityType.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err7];
        } else {
          vErrors.push(err7);
        }
        errors++;
      }
    }
    if (data.entityId !== void 0) {
      let data1 = data.entityId;
      if (typeof data1 === "string") {
        if (!pattern3.test(data1)) {
          const err8 = { instancePath: instancePath + "/entityId", schemaPath: "#/properties/entityId/pattern", keyword: "pattern", params: { pattern: "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, message: 'must match pattern "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$"' };
          if (vErrors === null) {
            vErrors = [err8];
          } else {
            vErrors.push(err8);
          }
          errors++;
        }
        if (!formats0.test(data1)) {
          const err9 = { instancePath: instancePath + "/entityId", schemaPath: "#/properties/entityId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
          if (vErrors === null) {
            vErrors = [err9];
          } else {
            vErrors.push(err9);
          }
          errors++;
        }
      } else {
        const err10 = { instancePath: instancePath + "/entityId", schemaPath: "#/properties/entityId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err10];
        } else {
          vErrors.push(err10);
        }
        errors++;
      }
    }
    if (data.itemId !== void 0) {
      let data2 = data.itemId;
      const _errs11 = errors;
      let valid2 = false;
      const _errs12 = errors;
      if (typeof data2 === "string") {
        if (!pattern3.test(data2)) {
          const err11 = { instancePath: instancePath + "/itemId", schemaPath: "#/properties/itemId/anyOf/0/pattern", keyword: "pattern", params: { pattern: "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, message: 'must match pattern "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$"' };
          if (vErrors === null) {
            vErrors = [err11];
          } else {
            vErrors.push(err11);
          }
          errors++;
        }
        if (!formats0.test(data2)) {
          const err12 = { instancePath: instancePath + "/itemId", schemaPath: "#/properties/itemId/anyOf/0/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
          if (vErrors === null) {
            vErrors = [err12];
          } else {
            vErrors.push(err12);
          }
          errors++;
        }
      } else {
        const err13 = { instancePath: instancePath + "/itemId", schemaPath: "#/properties/itemId/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err13];
        } else {
          vErrors.push(err13);
        }
        errors++;
      }
      var _valid1 = _errs12 === errors;
      valid2 = valid2 || _valid1;
      const _errs14 = errors;
      if (data2 !== null) {
        const err14 = { instancePath: instancePath + "/itemId", schemaPath: "#/properties/itemId/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
        if (vErrors === null) {
          vErrors = [err14];
        } else {
          vErrors.push(err14);
        }
        errors++;
      }
      var _valid1 = _errs14 === errors;
      valid2 = valid2 || _valid1;
      if (!valid2) {
        const err15 = { instancePath: instancePath + "/itemId", schemaPath: "#/properties/itemId/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err15];
        } else {
          vErrors.push(err15);
        }
        errors++;
      } else {
        errors = _errs11;
        if (vErrors !== null) {
          if (_errs11) {
            vErrors.length = _errs11;
          } else {
            vErrors = null;
          }
        }
      }
    }
    if (data.fieldPath !== void 0) {
      let data3 = data.fieldPath;
      if (typeof data3 === "string") {
        if (func1(data3) > 500) {
          const err16 = { instancePath: instancePath + "/fieldPath", schemaPath: "#/properties/fieldPath/maxLength", keyword: "maxLength", params: { limit: 500 }, message: "must NOT have more than 500 characters" };
          if (vErrors === null) {
            vErrors = [err16];
          } else {
            vErrors.push(err16);
          }
          errors++;
        }
        if (!pattern4.test(data3)) {
          const err17 = { instancePath: instancePath + "/fieldPath", schemaPath: "#/properties/fieldPath/pattern", keyword: "pattern", params: { pattern: "^(?:/(?:[^~/]|~0|~1)*)*$" }, message: 'must match pattern "^(?:/(?:[^~/]|~0|~1)*)*$"' };
          if (vErrors === null) {
            vErrors = [err17];
          } else {
            vErrors.push(err17);
          }
          errors++;
        }
      } else {
        const err18 = { instancePath: instancePath + "/fieldPath", schemaPath: "#/properties/fieldPath/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err18];
        } else {
          vErrors.push(err18);
        }
        errors++;
      }
    }
    if (data.quote !== void 0) {
      let data4 = data.quote;
      const _errs19 = errors;
      let valid3 = false;
      const _errs20 = errors;
      if (typeof data4 === "string") {
        if (func1(data4) > 1e3) {
          const err19 = { instancePath: instancePath + "/quote", schemaPath: "#/properties/quote/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 1e3 }, message: "must NOT have more than 1000 characters" };
          if (vErrors === null) {
            vErrors = [err19];
          } else {
            vErrors.push(err19);
          }
          errors++;
        }
        if (func1(data4) < 0) {
          const err20 = { instancePath: instancePath + "/quote", schemaPath: "#/properties/quote/anyOf/0/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
          if (vErrors === null) {
            vErrors = [err20];
          } else {
            vErrors.push(err20);
          }
          errors++;
        }
      } else {
        const err21 = { instancePath: instancePath + "/quote", schemaPath: "#/properties/quote/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err21];
        } else {
          vErrors.push(err21);
        }
        errors++;
      }
      var _valid2 = _errs20 === errors;
      valid3 = valid3 || _valid2;
      const _errs22 = errors;
      if (data4 !== null) {
        const err22 = { instancePath: instancePath + "/quote", schemaPath: "#/properties/quote/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
        if (vErrors === null) {
          vErrors = [err22];
        } else {
          vErrors.push(err22);
        }
        errors++;
      }
      var _valid2 = _errs22 === errors;
      valid3 = valid3 || _valid2;
      if (!valid3) {
        const err23 = { instancePath: instancePath + "/quote", schemaPath: "#/properties/quote/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err23];
        } else {
          vErrors.push(err23);
        }
        errors++;
      } else {
        errors = _errs19;
        if (vErrors !== null) {
          if (_errs19) {
            vErrors.length = _errs19;
          } else {
            vErrors = null;
          }
        }
      }
    }
    if (data.range !== void 0) {
      let data5 = data.range;
      const _errs25 = errors;
      let valid4 = false;
      const _errs26 = errors;
      if (data5 && typeof data5 == "object" && !Array.isArray(data5)) {
        if (data5.start === void 0) {
          const err24 = { instancePath: instancePath + "/range", schemaPath: "#/properties/range/anyOf/0/required", keyword: "required", params: { missingProperty: "start" }, message: "must have required property 'start'" };
          if (vErrors === null) {
            vErrors = [err24];
          } else {
            vErrors.push(err24);
          }
          errors++;
        }
        if (data5.end === void 0) {
          const err25 = { instancePath: instancePath + "/range", schemaPath: "#/properties/range/anyOf/0/required", keyword: "required", params: { missingProperty: "end" }, message: "must have required property 'end'" };
          if (vErrors === null) {
            vErrors = [err25];
          } else {
            vErrors.push(err25);
          }
          errors++;
        }
        if (data5.unit === void 0) {
          const err26 = { instancePath: instancePath + "/range", schemaPath: "#/properties/range/anyOf/0/required", keyword: "required", params: { missingProperty: "unit" }, message: "must have required property 'unit'" };
          if (vErrors === null) {
            vErrors = [err26];
          } else {
            vErrors.push(err26);
          }
          errors++;
        }
        for (const key1 in data5) {
          if (!(key1 === "start" || key1 === "end" || key1 === "unit")) {
            const err27 = { instancePath: instancePath + "/range", schemaPath: "#/properties/range/anyOf/0/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key1 }, message: "must NOT have additional properties" };
            if (vErrors === null) {
              vErrors = [err27];
            } else {
              vErrors.push(err27);
            }
            errors++;
          }
        }
        if (data5.start !== void 0) {
          let data6 = data5.start;
          if (!(typeof data6 == "number" && (!(data6 % 1) && !isNaN(data6)) && isFinite(data6))) {
            const err28 = { instancePath: instancePath + "/range/start", schemaPath: "#/properties/range/anyOf/0/properties/start/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
            if (vErrors === null) {
              vErrors = [err28];
            } else {
              vErrors.push(err28);
            }
            errors++;
          }
          if (typeof data6 == "number" && isFinite(data6)) {
            if (data6 < 0 || isNaN(data6)) {
              const err29 = { instancePath: instancePath + "/range/start", schemaPath: "#/properties/range/anyOf/0/properties/start/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
              if (vErrors === null) {
                vErrors = [err29];
              } else {
                vErrors.push(err29);
              }
              errors++;
            }
          }
        }
        if (data5.end !== void 0) {
          let data7 = data5.end;
          if (!(typeof data7 == "number" && (!(data7 % 1) && !isNaN(data7)) && isFinite(data7))) {
            const err30 = { instancePath: instancePath + "/range/end", schemaPath: "#/properties/range/anyOf/0/properties/end/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
            if (vErrors === null) {
              vErrors = [err30];
            } else {
              vErrors.push(err30);
            }
            errors++;
          }
          if (typeof data7 == "number" && isFinite(data7)) {
            if (data7 < 0 || isNaN(data7)) {
              const err31 = { instancePath: instancePath + "/range/end", schemaPath: "#/properties/range/anyOf/0/properties/end/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
              if (vErrors === null) {
                vErrors = [err31];
              } else {
                vErrors.push(err31);
              }
              errors++;
            }
          }
        }
        if (data5.unit !== void 0) {
          if ("unicodeCodePoint" !== data5.unit) {
            const err32 = { instancePath: instancePath + "/range/unit", schemaPath: "#/properties/range/anyOf/0/properties/unit/const", keyword: "const", params: { allowedValue: "unicodeCodePoint" }, message: "must be equal to constant" };
            if (vErrors === null) {
              vErrors = [err32];
            } else {
              vErrors.push(err32);
            }
            errors++;
          }
        }
      } else {
        const err33 = { instancePath: instancePath + "/range", schemaPath: "#/properties/range/anyOf/0/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err33];
        } else {
          vErrors.push(err33);
        }
        errors++;
      }
      var _valid3 = _errs26 === errors;
      valid4 = valid4 || _valid3;
      const _errs34 = errors;
      if (data5 !== null) {
        const err34 = { instancePath: instancePath + "/range", schemaPath: "#/properties/range/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
        if (vErrors === null) {
          vErrors = [err34];
        } else {
          vErrors.push(err34);
        }
        errors++;
      }
      var _valid3 = _errs34 === errors;
      valid4 = valid4 || _valid3;
      if (!valid4) {
        const err35 = { instancePath: instancePath + "/range", schemaPath: "#/properties/range/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err35];
        } else {
          vErrors.push(err35);
        }
        errors++;
      } else {
        errors = _errs25;
        if (vErrors !== null) {
          if (_errs25) {
            vErrors.length = _errs25;
          } else {
            vErrors = null;
          }
        }
      }
    }
  } else {
    const err36 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err36];
    } else {
      vErrors.push(err36);
    }
    errors++;
  }
  validate84.errors = vErrors;
  return errors === 0;
}
validate84.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
function validate64(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  ;
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate64.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.draft === void 0) {
      const err0 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "draft" }, message: "must have required property 'draft'" };
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
    if (data.fieldEvidence === void 0) {
      const err1 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "fieldEvidence" }, message: "must have required property 'fieldEvidence'" };
      if (vErrors === null) {
        vErrors = [err1];
      } else {
        vErrors.push(err1);
      }
      errors++;
    }
    if (data.confidence === void 0) {
      const err2 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "confidence" }, message: "must have required property 'confidence'" };
      if (vErrors === null) {
        vErrors = [err2];
      } else {
        vErrors.push(err2);
      }
      errors++;
    }
    if (data.warnings === void 0) {
      const err3 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "warnings" }, message: "must have required property 'warnings'" };
      if (vErrors === null) {
        vErrors = [err3];
      } else {
        vErrors.push(err3);
      }
      errors++;
    }
    if (data.unclassifiedFragments === void 0) {
      const err4 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "unclassifiedFragments" }, message: "must have required property 'unclassifiedFragments'" };
      if (vErrors === null) {
        vErrors = [err4];
      } else {
        vErrors.push(err4);
      }
      errors++;
    }
    for (const key0 in data) {
      if (!(key0 === "draft" || key0 === "fieldEvidence" || key0 === "confidence" || key0 === "warnings" || key0 === "unclassifiedFragments")) {
        const err5 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err5];
        } else {
          vErrors.push(err5);
        }
        errors++;
      }
    }
    if (data.draft !== void 0) {
      if (!validate65(data.draft, { instancePath: instancePath + "/draft", parentData: data, parentDataProperty: "draft", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate65.errors : vErrors.concat(validate65.errors);
        errors = vErrors.length;
      }
    }
    if (data.fieldEvidence !== void 0) {
      let data1 = data.fieldEvidence;
      if (Array.isArray(data1)) {
        if (data1.length > 1e3) {
          const err6 = { instancePath: instancePath + "/fieldEvidence", schemaPath: "#/properties/fieldEvidence/maxItems", keyword: "maxItems", params: { limit: 1e3 }, message: "must NOT have more than 1000 items" };
          if (vErrors === null) {
            vErrors = [err6];
          } else {
            vErrors.push(err6);
          }
          errors++;
        }
        if (data1.length < 0) {
          const err7 = { instancePath: instancePath + "/fieldEvidence", schemaPath: "#/properties/fieldEvidence/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
          if (vErrors === null) {
            vErrors = [err7];
          } else {
            vErrors.push(err7);
          }
          errors++;
        }
        const len0 = data1.length;
        for (let i0 = 0; i0 < len0; i0++) {
          if (!validate84(data1[i0], { instancePath: instancePath + "/fieldEvidence/" + i0, parentData: data1, parentDataProperty: i0, rootData, dynamicAnchors })) {
            vErrors = vErrors === null ? validate84.errors : vErrors.concat(validate84.errors);
            errors = vErrors.length;
          }
        }
      } else {
        const err8 = { instancePath: instancePath + "/fieldEvidence", schemaPath: "#/properties/fieldEvidence/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err8];
        } else {
          vErrors.push(err8);
        }
        errors++;
      }
    }
    if (data.confidence !== void 0) {
      let data3 = data.confidence;
      if (typeof data3 == "number" && isFinite(data3)) {
        if (data3 > 1 || isNaN(data3)) {
          const err9 = { instancePath: instancePath + "/confidence", schemaPath: "#/properties/confidence/maximum", keyword: "maximum", params: { comparison: "<=", limit: 1 }, message: "must be <= 1" };
          if (vErrors === null) {
            vErrors = [err9];
          } else {
            vErrors.push(err9);
          }
          errors++;
        }
        if (data3 < 0 || isNaN(data3)) {
          const err10 = { instancePath: instancePath + "/confidence", schemaPath: "#/properties/confidence/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
          if (vErrors === null) {
            vErrors = [err10];
          } else {
            vErrors.push(err10);
          }
          errors++;
        }
      } else {
        const err11 = { instancePath: instancePath + "/confidence", schemaPath: "#/properties/confidence/type", keyword: "type", params: { type: "number" }, message: "must be number" };
        if (vErrors === null) {
          vErrors = [err11];
        } else {
          vErrors.push(err11);
        }
        errors++;
      }
    }
    if (data.warnings !== void 0) {
      let data4 = data.warnings;
      if (Array.isArray(data4)) {
        if (data4.length > 100) {
          const err12 = { instancePath: instancePath + "/warnings", schemaPath: "#/properties/warnings/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
          if (vErrors === null) {
            vErrors = [err12];
          } else {
            vErrors.push(err12);
          }
          errors++;
        }
        if (data4.length < 0) {
          const err13 = { instancePath: instancePath + "/warnings", schemaPath: "#/properties/warnings/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
          if (vErrors === null) {
            vErrors = [err13];
          } else {
            vErrors.push(err13);
          }
          errors++;
        }
        const len1 = data4.length;
        for (let i1 = 0; i1 < len1; i1++) {
          if (!validate54(data4[i1], { instancePath: instancePath + "/warnings/" + i1, parentData: data4, parentDataProperty: i1, rootData, dynamicAnchors })) {
            vErrors = vErrors === null ? validate54.errors : vErrors.concat(validate54.errors);
            errors = vErrors.length;
          }
        }
      } else {
        const err14 = { instancePath: instancePath + "/warnings", schemaPath: "#/properties/warnings/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err14];
        } else {
          vErrors.push(err14);
        }
        errors++;
      }
    }
    if (data.unclassifiedFragments !== void 0) {
      let data6 = data.unclassifiedFragments;
      if (Array.isArray(data6)) {
        if (data6.length > 1e3) {
          const err15 = { instancePath: instancePath + "/unclassifiedFragments", schemaPath: "#/properties/unclassifiedFragments/maxItems", keyword: "maxItems", params: { limit: 1e3 }, message: "must NOT have more than 1000 items" };
          if (vErrors === null) {
            vErrors = [err15];
          } else {
            vErrors.push(err15);
          }
          errors++;
        }
        if (data6.length < 0) {
          const err16 = { instancePath: instancePath + "/unclassifiedFragments", schemaPath: "#/properties/unclassifiedFragments/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
          if (vErrors === null) {
            vErrors = [err16];
          } else {
            vErrors.push(err16);
          }
          errors++;
        }
        const len2 = data6.length;
        for (let i2 = 0; i2 < len2; i2++) {
          let data7 = data6[i2];
          if (data7 && typeof data7 == "object" && !Array.isArray(data7)) {
            if (data7.fragmentId === void 0) {
              const err17 = { instancePath: instancePath + "/unclassifiedFragments/" + i2, schemaPath: "#/properties/unclassifiedFragments/items/required", keyword: "required", params: { missingProperty: "fragmentId" }, message: "must have required property 'fragmentId'" };
              if (vErrors === null) {
                vErrors = [err17];
              } else {
                vErrors.push(err17);
              }
              errors++;
            }
            if (data7.text === void 0) {
              const err18 = { instancePath: instancePath + "/unclassifiedFragments/" + i2, schemaPath: "#/properties/unclassifiedFragments/items/required", keyword: "required", params: { missingProperty: "text" }, message: "must have required property 'text'" };
              if (vErrors === null) {
                vErrors = [err18];
              } else {
                vErrors.push(err18);
              }
              errors++;
            }
            if (data7.sourceBlockIds === void 0) {
              const err19 = { instancePath: instancePath + "/unclassifiedFragments/" + i2, schemaPath: "#/properties/unclassifiedFragments/items/required", keyword: "required", params: { missingProperty: "sourceBlockIds" }, message: "must have required property 'sourceBlockIds'" };
              if (vErrors === null) {
                vErrors = [err19];
              } else {
                vErrors.push(err19);
              }
              errors++;
            }
            for (const key1 in data7) {
              if (!(key1 === "fragmentId" || key1 === "text" || key1 === "sourceBlockIds")) {
                const err20 = { instancePath: instancePath + "/unclassifiedFragments/" + i2, schemaPath: "#/properties/unclassifiedFragments/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key1 }, message: "must NOT have additional properties" };
                if (vErrors === null) {
                  vErrors = [err20];
                } else {
                  vErrors.push(err20);
                }
                errors++;
              }
            }
            if (data7.fragmentId !== void 0) {
              let data8 = data7.fragmentId;
              if (typeof data8 === "string") {
                if (!pattern3.test(data8)) {
                  const err21 = { instancePath: instancePath + "/unclassifiedFragments/" + i2 + "/fragmentId", schemaPath: "#/properties/unclassifiedFragments/items/properties/fragmentId/pattern", keyword: "pattern", params: { pattern: "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, message: 'must match pattern "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$"' };
                  if (vErrors === null) {
                    vErrors = [err21];
                  } else {
                    vErrors.push(err21);
                  }
                  errors++;
                }
                if (!formats0.test(data8)) {
                  const err22 = { instancePath: instancePath + "/unclassifiedFragments/" + i2 + "/fragmentId", schemaPath: "#/properties/unclassifiedFragments/items/properties/fragmentId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
                  if (vErrors === null) {
                    vErrors = [err22];
                  } else {
                    vErrors.push(err22);
                  }
                  errors++;
                }
              } else {
                const err23 = { instancePath: instancePath + "/unclassifiedFragments/" + i2 + "/fragmentId", schemaPath: "#/properties/unclassifiedFragments/items/properties/fragmentId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err23];
                } else {
                  vErrors.push(err23);
                }
                errors++;
              }
            }
            if (data7.text !== void 0) {
              let data9 = data7.text;
              if (typeof data9 === "string") {
                if (func1(data9) > 2e4) {
                  const err24 = { instancePath: instancePath + "/unclassifiedFragments/" + i2 + "/text", schemaPath: "#/properties/unclassifiedFragments/items/properties/text/maxLength", keyword: "maxLength", params: { limit: 2e4 }, message: "must NOT have more than 20000 characters" };
                  if (vErrors === null) {
                    vErrors = [err24];
                  } else {
                    vErrors.push(err24);
                  }
                  errors++;
                }
                if (func1(data9) < 1) {
                  const err25 = { instancePath: instancePath + "/unclassifiedFragments/" + i2 + "/text", schemaPath: "#/properties/unclassifiedFragments/items/properties/text/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                  if (vErrors === null) {
                    vErrors = [err25];
                  } else {
                    vErrors.push(err25);
                  }
                  errors++;
                }
              } else {
                const err26 = { instancePath: instancePath + "/unclassifiedFragments/" + i2 + "/text", schemaPath: "#/properties/unclassifiedFragments/items/properties/text/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err26];
                } else {
                  vErrors.push(err26);
                }
                errors++;
              }
            }
            if (data7.sourceBlockIds !== void 0) {
              let data10 = data7.sourceBlockIds;
              if (Array.isArray(data10)) {
                if (data10.length > 100) {
                  const err27 = { instancePath: instancePath + "/unclassifiedFragments/" + i2 + "/sourceBlockIds", schemaPath: "#/properties/unclassifiedFragments/items/properties/sourceBlockIds/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" };
                  if (vErrors === null) {
                    vErrors = [err27];
                  } else {
                    vErrors.push(err27);
                  }
                  errors++;
                }
                if (data10.length < 1) {
                  const err28 = { instancePath: instancePath + "/unclassifiedFragments/" + i2 + "/sourceBlockIds", schemaPath: "#/properties/unclassifiedFragments/items/properties/sourceBlockIds/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" };
                  if (vErrors === null) {
                    vErrors = [err28];
                  } else {
                    vErrors.push(err28);
                  }
                  errors++;
                }
                const len3 = data10.length;
                for (let i3 = 0; i3 < len3; i3++) {
                  let data11 = data10[i3];
                  if (typeof data11 === "string") {
                    if (!pattern3.test(data11)) {
                      const err29 = { instancePath: instancePath + "/unclassifiedFragments/" + i2 + "/sourceBlockIds/" + i3, schemaPath: "#/properties/unclassifiedFragments/items/properties/sourceBlockIds/items/pattern", keyword: "pattern", params: { pattern: "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, message: 'must match pattern "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$"' };
                      if (vErrors === null) {
                        vErrors = [err29];
                      } else {
                        vErrors.push(err29);
                      }
                      errors++;
                    }
                    if (!formats0.test(data11)) {
                      const err30 = { instancePath: instancePath + "/unclassifiedFragments/" + i2 + "/sourceBlockIds/" + i3, schemaPath: "#/properties/unclassifiedFragments/items/properties/sourceBlockIds/items/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
                      if (vErrors === null) {
                        vErrors = [err30];
                      } else {
                        vErrors.push(err30);
                      }
                      errors++;
                    }
                  } else {
                    const err31 = { instancePath: instancePath + "/unclassifiedFragments/" + i2 + "/sourceBlockIds/" + i3, schemaPath: "#/properties/unclassifiedFragments/items/properties/sourceBlockIds/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err31];
                    } else {
                      vErrors.push(err31);
                    }
                    errors++;
                  }
                }
              } else {
                const err32 = { instancePath: instancePath + "/unclassifiedFragments/" + i2 + "/sourceBlockIds", schemaPath: "#/properties/unclassifiedFragments/items/properties/sourceBlockIds/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                if (vErrors === null) {
                  vErrors = [err32];
                } else {
                  vErrors.push(err32);
                }
                errors++;
              }
            }
          } else {
            const err33 = { instancePath: instancePath + "/unclassifiedFragments/" + i2, schemaPath: "#/properties/unclassifiedFragments/items/type", keyword: "type", params: { type: "object" }, message: "must be object" };
            if (vErrors === null) {
              vErrors = [err33];
            } else {
              vErrors.push(err33);
            }
            errors++;
          }
        }
      } else {
        const err34 = { instancePath: instancePath + "/unclassifiedFragments", schemaPath: "#/properties/unclassifiedFragments/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err34];
        } else {
          vErrors.push(err34);
        }
        errors++;
      }
    }
  } else {
    const err35 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err35];
    } else {
      vErrors.push(err35);
    }
    errors++;
  }
  validate64.errors = vErrors;
  return errors === 0;
}
validate64.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
var pattern30 = new RegExp("^[A-Z][A-Z0-9_]+$", "u");
var schema29 = { "$schema": "https://json-schema.org/draft/2020-12/schema", "$id": "https://schemas.jdlens.local/v2/ErrorDetail.schema.json", "title": "ErrorDetail", "type": "object", "additionalProperties": false, "properties": { "path": { "anyOf": [{ "type": "string", "pattern": "^(?:/(?:[^~/]|~0|~1)*)*$", "maxLength": 500 }, { "type": "null" }] }, "reason": { "type": "string", "minLength": 1, "maxLength": 200 }, "limit": { "anyOf": [{ "type": "number" }, { "type": "string", "minLength": 0, "maxLength": 100 }, { "type": "null" }] }, "stage": { "anyOf": [{ "type": "string", "minLength": 0, "maxLength": 100 }, { "type": "null" }] }, "upstreamCategory": { "anyOf": [{ "type": "string", "minLength": 0, "maxLength": 100 }, { "type": "null" }] }, "upstreamStatusClass": { "anyOf": [{ "enum": ["4xx", "5xx", "timeout", "tls", "dns", "connection", "content-type", "too-large", "unknown"] }, { "type": "null" }] }, "retryAfterSeconds": { "anyOf": [{ "type": "integer", "minimum": 0 }, { "type": "null" }] } }, "required": ["reason"], "x-jdlens-contract-version": "2.0.0", "x-jdlens-source-hashes": { "PRD-V2.0-P00.md": "63c3427facf171566e2d25106fff872b3dbbacf61c7a921d7185b961438b89e7", "TRD-Backend-V2.0.md": "1e61f79e087a749b151984e58fd3b8d52bb31dc17923c7ecbd44f15e1f76dc7e", "TRD-Frontend-V2.0.md": "f5de378814cb4095a5a52af416ba7b93cd33ee66eab6c818d7f5bd1de9041cbc", "M0-Frontend-Contract-Review.md": "3dc110801a9c26af036d5a839d60c39be7bfd0a8a7d6a120f910038e622f6684", "M0-Frontend-Contract-Candidate-Review.md": "8bc89218a3a83d258b9db8d507c7a9cac82ba9bcce9490723b6fb96ee5668846", "M0-Frontend-Contract-Delta-Review.md": "539c800a7ef870537797ec9e9e4718fbbb77010779e32e3d4c482990a8ad2375" } };
function validate90(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  ;
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate90.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.reason === void 0) {
      const err0 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "reason" }, message: "must have required property 'reason'" };
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
    for (const key0 in data) {
      if (!(key0 === "path" || key0 === "reason" || key0 === "limit" || key0 === "stage" || key0 === "upstreamCategory" || key0 === "upstreamStatusClass" || key0 === "retryAfterSeconds")) {
        const err1 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err1];
        } else {
          vErrors.push(err1);
        }
        errors++;
      }
    }
    if (data.path !== void 0) {
      let data0 = data.path;
      const _errs5 = errors;
      let valid1 = false;
      const _errs6 = errors;
      if (typeof data0 === "string") {
        if (func1(data0) > 500) {
          const err2 = { instancePath: instancePath + "/path", schemaPath: "#/properties/path/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 500 }, message: "must NOT have more than 500 characters" };
          if (vErrors === null) {
            vErrors = [err2];
          } else {
            vErrors.push(err2);
          }
          errors++;
        }
        if (!pattern4.test(data0)) {
          const err3 = { instancePath: instancePath + "/path", schemaPath: "#/properties/path/anyOf/0/pattern", keyword: "pattern", params: { pattern: "^(?:/(?:[^~/]|~0|~1)*)*$" }, message: 'must match pattern "^(?:/(?:[^~/]|~0|~1)*)*$"' };
          if (vErrors === null) {
            vErrors = [err3];
          } else {
            vErrors.push(err3);
          }
          errors++;
        }
      } else {
        const err4 = { instancePath: instancePath + "/path", schemaPath: "#/properties/path/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err4];
        } else {
          vErrors.push(err4);
        }
        errors++;
      }
      var _valid0 = _errs6 === errors;
      valid1 = valid1 || _valid0;
      const _errs8 = errors;
      if (data0 !== null) {
        const err5 = { instancePath: instancePath + "/path", schemaPath: "#/properties/path/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
        if (vErrors === null) {
          vErrors = [err5];
        } else {
          vErrors.push(err5);
        }
        errors++;
      }
      var _valid0 = _errs8 === errors;
      valid1 = valid1 || _valid0;
      if (!valid1) {
        const err6 = { instancePath: instancePath + "/path", schemaPath: "#/properties/path/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err6];
        } else {
          vErrors.push(err6);
        }
        errors++;
      } else {
        errors = _errs5;
        if (vErrors !== null) {
          if (_errs5) {
            vErrors.length = _errs5;
          } else {
            vErrors = null;
          }
        }
      }
    }
    if (data.reason !== void 0) {
      let data1 = data.reason;
      if (typeof data1 === "string") {
        if (func1(data1) > 200) {
          const err7 = { instancePath: instancePath + "/reason", schemaPath: "#/properties/reason/maxLength", keyword: "maxLength", params: { limit: 200 }, message: "must NOT have more than 200 characters" };
          if (vErrors === null) {
            vErrors = [err7];
          } else {
            vErrors.push(err7);
          }
          errors++;
        }
        if (func1(data1) < 1) {
          const err8 = { instancePath: instancePath + "/reason", schemaPath: "#/properties/reason/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
          if (vErrors === null) {
            vErrors = [err8];
          } else {
            vErrors.push(err8);
          }
          errors++;
        }
      } else {
        const err9 = { instancePath: instancePath + "/reason", schemaPath: "#/properties/reason/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err9];
        } else {
          vErrors.push(err9);
        }
        errors++;
      }
    }
    if (data.limit !== void 0) {
      let data2 = data.limit;
      const _errs13 = errors;
      let valid2 = false;
      const _errs14 = errors;
      if (!(typeof data2 == "number" && isFinite(data2))) {
        const err10 = { instancePath: instancePath + "/limit", schemaPath: "#/properties/limit/anyOf/0/type", keyword: "type", params: { type: "number" }, message: "must be number" };
        if (vErrors === null) {
          vErrors = [err10];
        } else {
          vErrors.push(err10);
        }
        errors++;
      }
      var _valid1 = _errs14 === errors;
      valid2 = valid2 || _valid1;
      const _errs16 = errors;
      if (typeof data2 === "string") {
        if (func1(data2) > 100) {
          const err11 = { instancePath: instancePath + "/limit", schemaPath: "#/properties/limit/anyOf/1/maxLength", keyword: "maxLength", params: { limit: 100 }, message: "must NOT have more than 100 characters" };
          if (vErrors === null) {
            vErrors = [err11];
          } else {
            vErrors.push(err11);
          }
          errors++;
        }
        if (func1(data2) < 0) {
          const err12 = { instancePath: instancePath + "/limit", schemaPath: "#/properties/limit/anyOf/1/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
          if (vErrors === null) {
            vErrors = [err12];
          } else {
            vErrors.push(err12);
          }
          errors++;
        }
      } else {
        const err13 = { instancePath: instancePath + "/limit", schemaPath: "#/properties/limit/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err13];
        } else {
          vErrors.push(err13);
        }
        errors++;
      }
      var _valid1 = _errs16 === errors;
      valid2 = valid2 || _valid1;
      const _errs18 = errors;
      if (data2 !== null) {
        const err14 = { instancePath: instancePath + "/limit", schemaPath: "#/properties/limit/anyOf/2/type", keyword: "type", params: { type: "null" }, message: "must be null" };
        if (vErrors === null) {
          vErrors = [err14];
        } else {
          vErrors.push(err14);
        }
        errors++;
      }
      var _valid1 = _errs18 === errors;
      valid2 = valid2 || _valid1;
      if (!valid2) {
        const err15 = { instancePath: instancePath + "/limit", schemaPath: "#/properties/limit/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err15];
        } else {
          vErrors.push(err15);
        }
        errors++;
      } else {
        errors = _errs13;
        if (vErrors !== null) {
          if (_errs13) {
            vErrors.length = _errs13;
          } else {
            vErrors = null;
          }
        }
      }
    }
    if (data.stage !== void 0) {
      let data3 = data.stage;
      const _errs21 = errors;
      let valid3 = false;
      const _errs22 = errors;
      if (typeof data3 === "string") {
        if (func1(data3) > 100) {
          const err16 = { instancePath: instancePath + "/stage", schemaPath: "#/properties/stage/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 100 }, message: "must NOT have more than 100 characters" };
          if (vErrors === null) {
            vErrors = [err16];
          } else {
            vErrors.push(err16);
          }
          errors++;
        }
        if (func1(data3) < 0) {
          const err17 = { instancePath: instancePath + "/stage", schemaPath: "#/properties/stage/anyOf/0/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
          if (vErrors === null) {
            vErrors = [err17];
          } else {
            vErrors.push(err17);
          }
          errors++;
        }
      } else {
        const err18 = { instancePath: instancePath + "/stage", schemaPath: "#/properties/stage/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err18];
        } else {
          vErrors.push(err18);
        }
        errors++;
      }
      var _valid2 = _errs22 === errors;
      valid3 = valid3 || _valid2;
      const _errs24 = errors;
      if (data3 !== null) {
        const err19 = { instancePath: instancePath + "/stage", schemaPath: "#/properties/stage/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
        if (vErrors === null) {
          vErrors = [err19];
        } else {
          vErrors.push(err19);
        }
        errors++;
      }
      var _valid2 = _errs24 === errors;
      valid3 = valid3 || _valid2;
      if (!valid3) {
        const err20 = { instancePath: instancePath + "/stage", schemaPath: "#/properties/stage/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err20];
        } else {
          vErrors.push(err20);
        }
        errors++;
      } else {
        errors = _errs21;
        if (vErrors !== null) {
          if (_errs21) {
            vErrors.length = _errs21;
          } else {
            vErrors = null;
          }
        }
      }
    }
    if (data.upstreamCategory !== void 0) {
      let data4 = data.upstreamCategory;
      const _errs27 = errors;
      let valid4 = false;
      const _errs28 = errors;
      if (typeof data4 === "string") {
        if (func1(data4) > 100) {
          const err21 = { instancePath: instancePath + "/upstreamCategory", schemaPath: "#/properties/upstreamCategory/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 100 }, message: "must NOT have more than 100 characters" };
          if (vErrors === null) {
            vErrors = [err21];
          } else {
            vErrors.push(err21);
          }
          errors++;
        }
        if (func1(data4) < 0) {
          const err22 = { instancePath: instancePath + "/upstreamCategory", schemaPath: "#/properties/upstreamCategory/anyOf/0/minLength", keyword: "minLength", params: { limit: 0 }, message: "must NOT have fewer than 0 characters" };
          if (vErrors === null) {
            vErrors = [err22];
          } else {
            vErrors.push(err22);
          }
          errors++;
        }
      } else {
        const err23 = { instancePath: instancePath + "/upstreamCategory", schemaPath: "#/properties/upstreamCategory/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err23];
        } else {
          vErrors.push(err23);
        }
        errors++;
      }
      var _valid3 = _errs28 === errors;
      valid4 = valid4 || _valid3;
      const _errs30 = errors;
      if (data4 !== null) {
        const err24 = { instancePath: instancePath + "/upstreamCategory", schemaPath: "#/properties/upstreamCategory/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
        if (vErrors === null) {
          vErrors = [err24];
        } else {
          vErrors.push(err24);
        }
        errors++;
      }
      var _valid3 = _errs30 === errors;
      valid4 = valid4 || _valid3;
      if (!valid4) {
        const err25 = { instancePath: instancePath + "/upstreamCategory", schemaPath: "#/properties/upstreamCategory/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err25];
        } else {
          vErrors.push(err25);
        }
        errors++;
      } else {
        errors = _errs27;
        if (vErrors !== null) {
          if (_errs27) {
            vErrors.length = _errs27;
          } else {
            vErrors = null;
          }
        }
      }
    }
    if (data.upstreamStatusClass !== void 0) {
      let data5 = data.upstreamStatusClass;
      const _errs33 = errors;
      let valid5 = false;
      const _errs34 = errors;
      if (!(data5 === "4xx" || data5 === "5xx" || data5 === "timeout" || data5 === "tls" || data5 === "dns" || data5 === "connection" || data5 === "content-type" || data5 === "too-large" || data5 === "unknown")) {
        const err26 = { instancePath: instancePath + "/upstreamStatusClass", schemaPath: "#/properties/upstreamStatusClass/anyOf/0/enum", keyword: "enum", params: { allowedValues: schema29.properties.upstreamStatusClass.anyOf[0].enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err26];
        } else {
          vErrors.push(err26);
        }
        errors++;
      }
      var _valid4 = _errs34 === errors;
      valid5 = valid5 || _valid4;
      const _errs35 = errors;
      if (data5 !== null) {
        const err27 = { instancePath: instancePath + "/upstreamStatusClass", schemaPath: "#/properties/upstreamStatusClass/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
        if (vErrors === null) {
          vErrors = [err27];
        } else {
          vErrors.push(err27);
        }
        errors++;
      }
      var _valid4 = _errs35 === errors;
      valid5 = valid5 || _valid4;
      if (!valid5) {
        const err28 = { instancePath: instancePath + "/upstreamStatusClass", schemaPath: "#/properties/upstreamStatusClass/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err28];
        } else {
          vErrors.push(err28);
        }
        errors++;
      } else {
        errors = _errs33;
        if (vErrors !== null) {
          if (_errs33) {
            vErrors.length = _errs33;
          } else {
            vErrors = null;
          }
        }
      }
    }
    if (data.retryAfterSeconds !== void 0) {
      let data6 = data.retryAfterSeconds;
      const _errs38 = errors;
      let valid6 = false;
      const _errs39 = errors;
      if (!(typeof data6 == "number" && (!(data6 % 1) && !isNaN(data6)) && isFinite(data6))) {
        const err29 = { instancePath: instancePath + "/retryAfterSeconds", schemaPath: "#/properties/retryAfterSeconds/anyOf/0/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err29];
        } else {
          vErrors.push(err29);
        }
        errors++;
      }
      if (typeof data6 == "number" && isFinite(data6)) {
        if (data6 < 0 || isNaN(data6)) {
          const err30 = { instancePath: instancePath + "/retryAfterSeconds", schemaPath: "#/properties/retryAfterSeconds/anyOf/0/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
          if (vErrors === null) {
            vErrors = [err30];
          } else {
            vErrors.push(err30);
          }
          errors++;
        }
      }
      var _valid5 = _errs39 === errors;
      valid6 = valid6 || _valid5;
      const _errs41 = errors;
      if (data6 !== null) {
        const err31 = { instancePath: instancePath + "/retryAfterSeconds", schemaPath: "#/properties/retryAfterSeconds/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
        if (vErrors === null) {
          vErrors = [err31];
        } else {
          vErrors.push(err31);
        }
        errors++;
      }
      var _valid5 = _errs41 === errors;
      valid6 = valid6 || _valid5;
      if (!valid6) {
        const err32 = { instancePath: instancePath + "/retryAfterSeconds", schemaPath: "#/properties/retryAfterSeconds/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err32];
        } else {
          vErrors.push(err32);
        }
        errors++;
      } else {
        errors = _errs38;
        if (vErrors !== null) {
          if (_errs38) {
            vErrors.length = _errs38;
          } else {
            vErrors = null;
          }
        }
      }
    }
  } else {
    const err33 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err33];
    } else {
      vErrors.push(err33);
    }
    errors++;
  }
  validate90.errors = vErrors;
  return errors === 0;
}
validate90.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
function validate89(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  ;
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate89.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.code === void 0) {
      const err0 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "code" }, message: "must have required property 'code'" };
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
    if (data.message === void 0) {
      const err1 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "message" }, message: "must have required property 'message'" };
      if (vErrors === null) {
        vErrors = [err1];
      } else {
        vErrors.push(err1);
      }
      errors++;
    }
    if (data.retryable === void 0) {
      const err2 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "retryable" }, message: "must have required property 'retryable'" };
      if (vErrors === null) {
        vErrors = [err2];
      } else {
        vErrors.push(err2);
      }
      errors++;
    }
    if (data.details === void 0) {
      const err3 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "details" }, message: "must have required property 'details'" };
      if (vErrors === null) {
        vErrors = [err3];
      } else {
        vErrors.push(err3);
      }
      errors++;
    }
    for (const key0 in data) {
      if (!(key0 === "code" || key0 === "message" || key0 === "retryable" || key0 === "details")) {
        const err4 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err4];
        } else {
          vErrors.push(err4);
        }
        errors++;
      }
    }
    if (data.code !== void 0) {
      let data0 = data.code;
      if (typeof data0 === "string") {
        if (!pattern30.test(data0)) {
          const err5 = { instancePath: instancePath + "/code", schemaPath: "#/properties/code/pattern", keyword: "pattern", params: { pattern: "^[A-Z][A-Z0-9_]+$" }, message: 'must match pattern "^[A-Z][A-Z0-9_]+$"' };
          if (vErrors === null) {
            vErrors = [err5];
          } else {
            vErrors.push(err5);
          }
          errors++;
        }
      } else {
        const err6 = { instancePath: instancePath + "/code", schemaPath: "#/properties/code/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err6];
        } else {
          vErrors.push(err6);
        }
        errors++;
      }
    }
    if (data.message !== void 0) {
      let data1 = data.message;
      if (typeof data1 === "string") {
        if (func1(data1) > 1e3) {
          const err7 = { instancePath: instancePath + "/message", schemaPath: "#/properties/message/maxLength", keyword: "maxLength", params: { limit: 1e3 }, message: "must NOT have more than 1000 characters" };
          if (vErrors === null) {
            vErrors = [err7];
          } else {
            vErrors.push(err7);
          }
          errors++;
        }
        if (func1(data1) < 1) {
          const err8 = { instancePath: instancePath + "/message", schemaPath: "#/properties/message/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
          if (vErrors === null) {
            vErrors = [err8];
          } else {
            vErrors.push(err8);
          }
          errors++;
        }
      } else {
        const err9 = { instancePath: instancePath + "/message", schemaPath: "#/properties/message/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err9];
        } else {
          vErrors.push(err9);
        }
        errors++;
      }
    }
    if (data.retryable !== void 0) {
      if (typeof data.retryable !== "boolean") {
        const err10 = { instancePath: instancePath + "/retryable", schemaPath: "#/properties/retryable/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
        if (vErrors === null) {
          vErrors = [err10];
        } else {
          vErrors.push(err10);
        }
        errors++;
      }
    }
    if (data.details !== void 0) {
      let data3 = data.details;
      if (Array.isArray(data3)) {
        if (data3.length > 50) {
          const err11 = { instancePath: instancePath + "/details", schemaPath: "#/properties/details/maxItems", keyword: "maxItems", params: { limit: 50 }, message: "must NOT have more than 50 items" };
          if (vErrors === null) {
            vErrors = [err11];
          } else {
            vErrors.push(err11);
          }
          errors++;
        }
        if (data3.length < 0) {
          const err12 = { instancePath: instancePath + "/details", schemaPath: "#/properties/details/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
          if (vErrors === null) {
            vErrors = [err12];
          } else {
            vErrors.push(err12);
          }
          errors++;
        }
        const len0 = data3.length;
        for (let i0 = 0; i0 < len0; i0++) {
          if (!validate90(data3[i0], { instancePath: instancePath + "/details/" + i0, parentData: data3, parentDataProperty: i0, rootData, dynamicAnchors })) {
            vErrors = vErrors === null ? validate90.errors : vErrors.concat(validate90.errors);
            errors = vErrors.length;
          }
        }
      } else {
        const err13 = { instancePath: instancePath + "/details", schemaPath: "#/properties/details/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err13];
        } else {
          vErrors.push(err13);
        }
        errors++;
      }
    }
  } else {
    const err14 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err14];
    } else {
      vErrors.push(err14);
    }
    errors++;
  }
  validate89.errors = vErrors;
  return errors === 0;
}
validate89.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
function validate58(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  ;
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate58.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.taskId === void 0) {
      const err0 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "taskId" }, message: "must have required property 'taskId'" };
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
    if (data.stage === void 0) {
      const err1 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "stage" }, message: "must have required property 'stage'" };
      if (vErrors === null) {
        vErrors = [err1];
      } else {
        vErrors.push(err1);
      }
      errors++;
    }
    if (data.progress === void 0) {
      const err2 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "progress" }, message: "must have required property 'progress'" };
      if (vErrors === null) {
        vErrors = [err2];
      } else {
        vErrors.push(err2);
      }
      errors++;
    }
    if (data.parseResult === void 0) {
      const err3 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "parseResult" }, message: "must have required property 'parseResult'" };
      if (vErrors === null) {
        vErrors = [err3];
      } else {
        vErrors.push(err3);
      }
      errors++;
    }
    if (data.structureResult === void 0) {
      const err4 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "structureResult" }, message: "must have required property 'structureResult'" };
      if (vErrors === null) {
        vErrors = [err4];
      } else {
        vErrors.push(err4);
      }
      errors++;
    }
    if (data.reviewDraft === void 0) {
      const err5 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "reviewDraft" }, message: "must have required property 'reviewDraft'" };
      if (vErrors === null) {
        vErrors = [err5];
      } else {
        vErrors.push(err5);
      }
      errors++;
    }
    if (data.unclassifiedFragmentDecisions === void 0) {
      const err6 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "unclassifiedFragmentDecisions" }, message: "must have required property 'unclassifiedFragmentDecisions'" };
      if (vErrors === null) {
        vErrors = [err6];
      } else {
        vErrors.push(err6);
      }
      errors++;
    }
    if (data.error === void 0) {
      const err7 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "error" }, message: "must have required property 'error'" };
      if (vErrors === null) {
        vErrors = [err7];
      } else {
        vErrors.push(err7);
      }
      errors++;
    }
    if (data.expiresAt === void 0) {
      const err8 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "expiresAt" }, message: "must have required property 'expiresAt'" };
      if (vErrors === null) {
        vErrors = [err8];
      } else {
        vErrors.push(err8);
      }
      errors++;
    }
    if (data.updatedAt === void 0) {
      const err9 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "updatedAt" }, message: "must have required property 'updatedAt'" };
      if (vErrors === null) {
        vErrors = [err9];
      } else {
        vErrors.push(err9);
      }
      errors++;
    }
    for (const key0 in data) {
      if (!func10.call(schema22.properties, key0)) {
        const err10 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err10];
        } else {
          vErrors.push(err10);
        }
        errors++;
      }
    }
    if (data.taskId !== void 0) {
      let data0 = data.taskId;
      if (typeof data0 === "string") {
        if (!pattern3.test(data0)) {
          const err11 = { instancePath: instancePath + "/taskId", schemaPath: "#/properties/taskId/pattern", keyword: "pattern", params: { pattern: "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, message: 'must match pattern "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$"' };
          if (vErrors === null) {
            vErrors = [err11];
          } else {
            vErrors.push(err11);
          }
          errors++;
        }
        if (!formats0.test(data0)) {
          const err12 = { instancePath: instancePath + "/taskId", schemaPath: "#/properties/taskId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
          if (vErrors === null) {
            vErrors = [err12];
          } else {
            vErrors.push(err12);
          }
          errors++;
        }
      } else {
        const err13 = { instancePath: instancePath + "/taskId", schemaPath: "#/properties/taskId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err13];
        } else {
          vErrors.push(err13);
        }
        errors++;
      }
    }
    if (data.stage !== void 0) {
      let data1 = data.stage;
      if (!(data1 === "selected" || data1 === "uploading" || data1 === "extracting" || data1 === "structuring" || data1 === "reviewing" || data1 === "committing" || data1 === "completed" || data1 === "failed" || data1 === "cancelled" || data1 === "unknown")) {
        const err14 = { instancePath: instancePath + "/stage", schemaPath: "#/properties/stage/enum", keyword: "enum", params: { allowedValues: schema22.properties.stage.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err14];
        } else {
          vErrors.push(err14);
        }
        errors++;
      }
    }
    if (data.progress !== void 0) {
      let data2 = data.progress;
      if (typeof data2 == "number" && isFinite(data2)) {
        if (data2 > 1 || isNaN(data2)) {
          const err15 = { instancePath: instancePath + "/progress", schemaPath: "#/properties/progress/maximum", keyword: "maximum", params: { comparison: "<=", limit: 1 }, message: "must be <= 1" };
          if (vErrors === null) {
            vErrors = [err15];
          } else {
            vErrors.push(err15);
          }
          errors++;
        }
        if (data2 < 0 || isNaN(data2)) {
          const err16 = { instancePath: instancePath + "/progress", schemaPath: "#/properties/progress/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
          if (vErrors === null) {
            vErrors = [err16];
          } else {
            vErrors.push(err16);
          }
          errors++;
        }
      } else {
        const err17 = { instancePath: instancePath + "/progress", schemaPath: "#/properties/progress/type", keyword: "type", params: { type: "number" }, message: "must be number" };
        if (vErrors === null) {
          vErrors = [err17];
        } else {
          vErrors.push(err17);
        }
        errors++;
      }
    }
    if (data.parseResult !== void 0) {
      let data3 = data.parseResult;
      const _errs10 = errors;
      let valid1 = false;
      const _errs11 = errors;
      if (!validate59(data3, { instancePath: instancePath + "/parseResult", parentData: data, parentDataProperty: "parseResult", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate59.errors : vErrors.concat(validate59.errors);
        errors = vErrors.length;
      }
      var _valid0 = _errs11 === errors;
      valid1 = valid1 || _valid0;
      if (_valid0) {
        var props0 = true;
      }
      const _errs12 = errors;
      if (!validate52(data3, { instancePath: instancePath + "/parseResult", parentData: data, parentDataProperty: "parseResult", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate52.errors : vErrors.concat(validate52.errors);
        errors = vErrors.length;
      }
      var _valid0 = _errs12 === errors;
      valid1 = valid1 || _valid0;
      if (_valid0) {
        if (props0 !== true) {
          props0 = true;
        }
      }
      const _errs13 = errors;
      if (data3 !== null) {
        const err18 = { instancePath: instancePath + "/parseResult", schemaPath: "#/properties/parseResult/anyOf/2/type", keyword: "type", params: { type: "null" }, message: "must be null" };
        if (vErrors === null) {
          vErrors = [err18];
        } else {
          vErrors.push(err18);
        }
        errors++;
      }
      var _valid0 = _errs13 === errors;
      valid1 = valid1 || _valid0;
      if (!valid1) {
        const err19 = { instancePath: instancePath + "/parseResult", schemaPath: "#/properties/parseResult/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err19];
        } else {
          vErrors.push(err19);
        }
        errors++;
      } else {
        errors = _errs10;
        if (vErrors !== null) {
          if (_errs10) {
            vErrors.length = _errs10;
          } else {
            vErrors = null;
          }
        }
      }
    }
    if (data.structureResult !== void 0) {
      let data4 = data.structureResult;
      const _errs16 = errors;
      let valid2 = false;
      const _errs17 = errors;
      if (!validate64(data4, { instancePath: instancePath + "/structureResult", parentData: data, parentDataProperty: "structureResult", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate64.errors : vErrors.concat(validate64.errors);
        errors = vErrors.length;
      }
      var _valid1 = _errs17 === errors;
      valid2 = valid2 || _valid1;
      const _errs18 = errors;
      if (data4 !== null) {
        const err20 = { instancePath: instancePath + "/structureResult", schemaPath: "#/properties/structureResult/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
        if (vErrors === null) {
          vErrors = [err20];
        } else {
          vErrors.push(err20);
        }
        errors++;
      }
      var _valid1 = _errs18 === errors;
      valid2 = valid2 || _valid1;
      if (!valid2) {
        const err21 = { instancePath: instancePath + "/structureResult", schemaPath: "#/properties/structureResult/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err21];
        } else {
          vErrors.push(err21);
        }
        errors++;
      } else {
        errors = _errs16;
        if (vErrors !== null) {
          if (_errs16) {
            vErrors.length = _errs16;
          } else {
            vErrors = null;
          }
        }
      }
    }
    if (data.reviewDraft !== void 0) {
      let data5 = data.reviewDraft;
      const _errs21 = errors;
      let valid3 = false;
      const _errs22 = errors;
      if (!validate65(data5, { instancePath: instancePath + "/reviewDraft", parentData: data, parentDataProperty: "reviewDraft", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate65.errors : vErrors.concat(validate65.errors);
        errors = vErrors.length;
      }
      var _valid2 = _errs22 === errors;
      valid3 = valid3 || _valid2;
      const _errs23 = errors;
      if (data5 !== null) {
        const err22 = { instancePath: instancePath + "/reviewDraft", schemaPath: "#/properties/reviewDraft/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
        if (vErrors === null) {
          vErrors = [err22];
        } else {
          vErrors.push(err22);
        }
        errors++;
      }
      var _valid2 = _errs23 === errors;
      valid3 = valid3 || _valid2;
      if (!valid3) {
        const err23 = { instancePath: instancePath + "/reviewDraft", schemaPath: "#/properties/reviewDraft/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err23];
        } else {
          vErrors.push(err23);
        }
        errors++;
      } else {
        errors = _errs21;
        if (vErrors !== null) {
          if (_errs21) {
            vErrors.length = _errs21;
          } else {
            vErrors = null;
          }
        }
      }
    }
    if (data.unclassifiedFragmentDecisions !== void 0) {
      let data6 = data.unclassifiedFragmentDecisions;
      if (Array.isArray(data6)) {
        if (data6.length > 1e3) {
          const err24 = { instancePath: instancePath + "/unclassifiedFragmentDecisions", schemaPath: "#/properties/unclassifiedFragmentDecisions/maxItems", keyword: "maxItems", params: { limit: 1e3 }, message: "must NOT have more than 1000 items" };
          if (vErrors === null) {
            vErrors = [err24];
          } else {
            vErrors.push(err24);
          }
          errors++;
        }
        if (data6.length < 0) {
          const err25 = { instancePath: instancePath + "/unclassifiedFragmentDecisions", schemaPath: "#/properties/unclassifiedFragmentDecisions/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" };
          if (vErrors === null) {
            vErrors = [err25];
          } else {
            vErrors.push(err25);
          }
          errors++;
        }
        const len0 = data6.length;
        for (let i0 = 0; i0 < len0; i0++) {
          let data7 = data6[i0];
          if (data7 && typeof data7 == "object" && !Array.isArray(data7)) {
            if (data7.fragmentId === void 0) {
              const err26 = { instancePath: instancePath + "/unclassifiedFragmentDecisions/" + i0, schemaPath: "#/properties/unclassifiedFragmentDecisions/items/required", keyword: "required", params: { missingProperty: "fragmentId" }, message: "must have required property 'fragmentId'" };
              if (vErrors === null) {
                vErrors = [err26];
              } else {
                vErrors.push(err26);
              }
              errors++;
            }
            if (data7.disposition === void 0) {
              const err27 = { instancePath: instancePath + "/unclassifiedFragmentDecisions/" + i0, schemaPath: "#/properties/unclassifiedFragmentDecisions/items/required", keyword: "required", params: { missingProperty: "disposition" }, message: "must have required property 'disposition'" };
              if (vErrors === null) {
                vErrors = [err27];
              } else {
                vErrors.push(err27);
              }
              errors++;
            }
            if (data7.targetField === void 0) {
              const err28 = { instancePath: instancePath + "/unclassifiedFragmentDecisions/" + i0, schemaPath: "#/properties/unclassifiedFragmentDecisions/items/required", keyword: "required", params: { missingProperty: "targetField" }, message: "must have required property 'targetField'" };
              if (vErrors === null) {
                vErrors = [err28];
              } else {
                vErrors.push(err28);
              }
              errors++;
            }
            for (const key1 in data7) {
              if (!(key1 === "fragmentId" || key1 === "disposition" || key1 === "targetField")) {
                const err29 = { instancePath: instancePath + "/unclassifiedFragmentDecisions/" + i0, schemaPath: "#/properties/unclassifiedFragmentDecisions/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key1 }, message: "must NOT have additional properties" };
                if (vErrors === null) {
                  vErrors = [err29];
                } else {
                  vErrors.push(err29);
                }
                errors++;
              }
            }
            if (data7.fragmentId !== void 0) {
              let data8 = data7.fragmentId;
              if (typeof data8 === "string") {
                if (!pattern3.test(data8)) {
                  const err30 = { instancePath: instancePath + "/unclassifiedFragmentDecisions/" + i0 + "/fragmentId", schemaPath: "#/properties/unclassifiedFragmentDecisions/items/properties/fragmentId/pattern", keyword: "pattern", params: { pattern: "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" }, message: 'must match pattern "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$"' };
                  if (vErrors === null) {
                    vErrors = [err30];
                  } else {
                    vErrors.push(err30);
                  }
                  errors++;
                }
                if (!formats0.test(data8)) {
                  const err31 = { instancePath: instancePath + "/unclassifiedFragmentDecisions/" + i0 + "/fragmentId", schemaPath: "#/properties/unclassifiedFragmentDecisions/items/properties/fragmentId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
                  if (vErrors === null) {
                    vErrors = [err31];
                  } else {
                    vErrors.push(err31);
                  }
                  errors++;
                }
              } else {
                const err32 = { instancePath: instancePath + "/unclassifiedFragmentDecisions/" + i0 + "/fragmentId", schemaPath: "#/properties/unclassifiedFragmentDecisions/items/properties/fragmentId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err32];
                } else {
                  vErrors.push(err32);
                }
                errors++;
              }
            }
            if (data7.disposition !== void 0) {
              let data9 = data7.disposition;
              if (!(data9 === "pending" || data9 === "included" || data9 === "excluded" || data9 === "mapped")) {
                const err33 = { instancePath: instancePath + "/unclassifiedFragmentDecisions/" + i0 + "/disposition", schemaPath: "#/properties/unclassifiedFragmentDecisions/items/properties/disposition/enum", keyword: "enum", params: { allowedValues: schema22.properties.unclassifiedFragmentDecisions.items.properties.disposition.enum }, message: "must be equal to one of the allowed values" };
                if (vErrors === null) {
                  vErrors = [err33];
                } else {
                  vErrors.push(err33);
                }
                errors++;
              }
            }
            if (data7.targetField !== void 0) {
              let data10 = data7.targetField;
              const _errs34 = errors;
              let valid7 = false;
              const _errs35 = errors;
              if (typeof data10 === "string") {
                if (func1(data10) > 500) {
                  const err34 = { instancePath: instancePath + "/unclassifiedFragmentDecisions/" + i0 + "/targetField", schemaPath: "#/properties/unclassifiedFragmentDecisions/items/properties/targetField/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 500 }, message: "must NOT have more than 500 characters" };
                  if (vErrors === null) {
                    vErrors = [err34];
                  } else {
                    vErrors.push(err34);
                  }
                  errors++;
                }
                if (!pattern4.test(data10)) {
                  const err35 = { instancePath: instancePath + "/unclassifiedFragmentDecisions/" + i0 + "/targetField", schemaPath: "#/properties/unclassifiedFragmentDecisions/items/properties/targetField/anyOf/0/pattern", keyword: "pattern", params: { pattern: "^(?:/(?:[^~/]|~0|~1)*)*$" }, message: 'must match pattern "^(?:/(?:[^~/]|~0|~1)*)*$"' };
                  if (vErrors === null) {
                    vErrors = [err35];
                  } else {
                    vErrors.push(err35);
                  }
                  errors++;
                }
              } else {
                const err36 = { instancePath: instancePath + "/unclassifiedFragmentDecisions/" + i0 + "/targetField", schemaPath: "#/properties/unclassifiedFragmentDecisions/items/properties/targetField/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err36];
                } else {
                  vErrors.push(err36);
                }
                errors++;
              }
              var _valid3 = _errs35 === errors;
              valid7 = valid7 || _valid3;
              const _errs37 = errors;
              if (data10 !== null) {
                const err37 = { instancePath: instancePath + "/unclassifiedFragmentDecisions/" + i0 + "/targetField", schemaPath: "#/properties/unclassifiedFragmentDecisions/items/properties/targetField/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                if (vErrors === null) {
                  vErrors = [err37];
                } else {
                  vErrors.push(err37);
                }
                errors++;
              }
              var _valid3 = _errs37 === errors;
              valid7 = valid7 || _valid3;
              if (!valid7) {
                const err38 = { instancePath: instancePath + "/unclassifiedFragmentDecisions/" + i0 + "/targetField", schemaPath: "#/properties/unclassifiedFragmentDecisions/items/properties/targetField/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                if (vErrors === null) {
                  vErrors = [err38];
                } else {
                  vErrors.push(err38);
                }
                errors++;
              } else {
                errors = _errs34;
                if (vErrors !== null) {
                  if (_errs34) {
                    vErrors.length = _errs34;
                  } else {
                    vErrors = null;
                  }
                }
              }
            }
          } else {
            const err39 = { instancePath: instancePath + "/unclassifiedFragmentDecisions/" + i0, schemaPath: "#/properties/unclassifiedFragmentDecisions/items/type", keyword: "type", params: { type: "object" }, message: "must be object" };
            if (vErrors === null) {
              vErrors = [err39];
            } else {
              vErrors.push(err39);
            }
            errors++;
          }
        }
      } else {
        const err40 = { instancePath: instancePath + "/unclassifiedFragmentDecisions", schemaPath: "#/properties/unclassifiedFragmentDecisions/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err40];
        } else {
          vErrors.push(err40);
        }
        errors++;
      }
    }
    if (data.error !== void 0) {
      let data11 = data.error;
      const _errs40 = errors;
      let valid8 = false;
      const _errs41 = errors;
      if (!validate89(data11, { instancePath: instancePath + "/error", parentData: data, parentDataProperty: "error", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate89.errors : vErrors.concat(validate89.errors);
        errors = vErrors.length;
      }
      var _valid4 = _errs41 === errors;
      valid8 = valid8 || _valid4;
      const _errs42 = errors;
      if (data11 !== null) {
        const err41 = { instancePath: instancePath + "/error", schemaPath: "#/properties/error/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
        if (vErrors === null) {
          vErrors = [err41];
        } else {
          vErrors.push(err41);
        }
        errors++;
      }
      var _valid4 = _errs42 === errors;
      valid8 = valid8 || _valid4;
      if (!valid8) {
        const err42 = { instancePath: instancePath + "/error", schemaPath: "#/properties/error/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err42];
        } else {
          vErrors.push(err42);
        }
        errors++;
      } else {
        errors = _errs40;
        if (vErrors !== null) {
          if (_errs40) {
            vErrors.length = _errs40;
          } else {
            vErrors = null;
          }
        }
      }
    }
    if (data.expiresAt !== void 0) {
      let data12 = data.expiresAt;
      if (typeof data12 === "string") {
        if (!formats36.validate(data12)) {
          const err43 = { instancePath: instancePath + "/expiresAt", schemaPath: "#/properties/expiresAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' };
          if (vErrors === null) {
            vErrors = [err43];
          } else {
            vErrors.push(err43);
          }
          errors++;
        }
      } else {
        const err44 = { instancePath: instancePath + "/expiresAt", schemaPath: "#/properties/expiresAt/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err44];
        } else {
          vErrors.push(err44);
        }
        errors++;
      }
    }
    if (data.updatedAt !== void 0) {
      let data13 = data.updatedAt;
      if (typeof data13 === "string") {
        if (!formats36.validate(data13)) {
          const err45 = { instancePath: instancePath + "/updatedAt", schemaPath: "#/properties/updatedAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' };
          if (vErrors === null) {
            vErrors = [err45];
          } else {
            vErrors.push(err45);
          }
          errors++;
        }
      } else {
        const err46 = { instancePath: instancePath + "/updatedAt", schemaPath: "#/properties/updatedAt/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err46];
        } else {
          vErrors.push(err46);
        }
        errors++;
      }
    }
  } else {
    const err47 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err47];
    } else {
      vErrors.push(err47);
    }
    errors++;
  }
  validate58.errors = vErrors;
  return errors === 0;
}
validate58.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
export {
  MarkdownParseResult,
  ResumeImportTask
};
