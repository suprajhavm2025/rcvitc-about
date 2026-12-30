# API

The `GET` routes return JSON and are cached at the edge for five minutes. Types are in `lib/types.ts`.

| Route | Returns |
| --- | --- |
| `GET /api/timeline` | `Milestone[]`, oldest first |
| `GET /api/departments` | `Department[]` |
| `GET /api/stats` | `{ stats: Stat[], highlights: Highlight[] }` |

## `POST /api/contact`

Send `{ "name", "email", "message" }`. The message is forwarded to `CONTACT_WEBHOOK_URL`.

| Status | Meaning |
| --- | --- |
| 200 | `{ "ok": true }`. Also returned, without sending, when the hidden `website` field is filled in |
| 400 | A field is missing, too long or not valid |
| 502 | The webhook refused the message or didn't answer |
| 503 | `CONTACT_WEBHOOK_URL` isn't set |

Errors return `{ "error": "text to show the visitor" }`. There is no rate limit yet.
