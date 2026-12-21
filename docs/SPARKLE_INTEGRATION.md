# Direct telemetry

Use `POST /api/v1/ingest` for a custom JSON integration. For automatic collection, point Sparkle's `SUFeedURL` at the [appcast proxy](APPCAST_PROXY.md). Only the proxy serves XML.

## Request

[Register the bundle identifier](app-registration.md) first. This example uses the disposable test app from the database bootstrap.

```sh
curl -i http://localhost:3000/api/v1/ingest \
  -H 'Content-Type: application/json' \
  -d '{
    "bundleIdentifier": "com.mycompany.myawesomeapp",
    "appVersion": "2.1.0",
    "osVersion": "14.2",
    "cputype": "16777228",
    "ncpu": 8,
    "lang": "en",
    "model": "MacBookPro18,3",
    "ramMB": "16384"
  }'
```

Only `bundleIdentifier` is required. Use a non-empty string matching the registry exactly. Optional text fields accept strings or null. CPU codes `"16777228"` and `"16777223"` map to arm64 and x86_64. Core count and memory accept non-negative integers or decimal integer strings up to 2,147,483,647. Empty, omitted and null values are stored as absent.

By default, the server uses the first forwarded IP address, falling back to the real IP header or a shared unknown value. A supplied `ip` string takes precedence. Only the digest derived from that value and the UTC receipt date is stored. The day is fixed before reading the request body and querying the registry. See the [privacy and storage notes](architecture.md) before sending real data.

## Responses

| Status | Meaning                                                                 |
| ------ | ----------------------------------------------------------------------- |
| 201    | The report was stored. The response is `{"message":"Report received"}`. |
| 400    | Malformed JSON, invalid fields or an unknown bundle identifier.         |
| 500    | Registry or storage failure, including a malformed database response.   |
