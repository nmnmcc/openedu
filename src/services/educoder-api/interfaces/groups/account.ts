import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup } from "effect/http-api";

export const Account = HttpApiGroup.make("Account")
  .add(
    HttpApiEndpoint.post("login", "/api/accounts/login.json", {
      /*
      Sample: POST /api/accounts/login.json
      {
        "login": "<username>",
        "password": "<encrypted password>",
        "autologin": true
      }
      */
      payload: Schema.Struct({
        login: Schema.String,
        password: Schema.String,
        autologin: Schema.optionalKey(Schema.NullishOr(Schema.Boolean)),
      }),
    }),
  )
  .add(
    HttpApiEndpoint.get("logout", "/api/accounts/logout.json", {
      /*
      Sample: GET /api/accounts/logout.json
      {
        "zzud": "<login>"
      }
      */
      query: {
        zzud: Schema.String,
      },
    }),
  );
