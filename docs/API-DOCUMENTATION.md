# SINC API

Most reads and writes go straight from the clients to Supabase (PostgREST, Storage,
Realtime), protected by Row Level Security. The project owns only a few server
endpoints of its own, documented below.

## 1. Supabase data access

- **Base:** `${SUPABASE_URL}/rest/v1/<table>` through `@supabase/supabase-js`.
- **Auth:** the signed-in user's access token. Anonymous requests see only what policies allow
  for the `anon` role, which is almost nothing.
- **Tables:** see `DATABASE.md`.
- **Embeds use explicit FK names**, for example
  `author:profiles!posts_user_id_fkey(id,name,username,avatar_url,role)`. Renaming a foreign key breaks these queries.
- **Mobile data functions** live in `apps/mobile/src/features/api.ts` and `messaging.ts`:
  - fetchFeed: cursor pagination on `created_at`, page size 20.
  - setLike and setSaved: idempotent, so a duplicate `23505` counts as success.
  - createPost, fetchPost, fetchComments, addComment, searchProfiles, fetchProfile,
    fetchUserPosts, fetchFollowCounts, updateProfileBasics.
  - Conversations, messages, domain channel messages and notifications.

Validation for user input is in `@sinc/shared` (`postSchema`, `commentSchema`,
`messageSchema`, `profileBasicsSchema`, `signUpSchema`, …). Database constraints and RLS remain the final authority.

## 2. Web push routes (Next.js, Node runtime)

All three routes:
- Require `Authorization: Bearer <supabase access token>`. The token is verified server-side.
- Accept and return JSON.
- Return `{ "error": string }` with a matching status code on failure.

### POST `/api/register-web-push`

Stores a browser push subscription for the caller.

```json
{ "userId": "<caller uuid>", "subscription": { "endpoint": "https://…", "keys": { "p256dh": "…", "auth": "…" } } }
```

| Status | Meaning |
|---|---|
| 200 | `{ "success": true, "record": {…} }` |
| 400 | Invalid JSON, missing `userId`, or invalid subscription |
| 401 | Missing or invalid token |
| 403 | `userId` differs from the token subject |
| 500 | Storage failure |

### POST `/api/unregister-web-push`

```json
{ "userId": "<caller uuid>", "endpoint": "https://…" }
```

Responds 200 `{ "success": true }`. Errors follow the same rules as register; `endpoint` must be HTTPS.

### POST `/api/send-web-push`

Sends a push notification about an event the caller caused.

```json
{
  "recipientId": "<uuid>",
  "type": "message | follow_request | follow_accepted | like | comment | mention | system | test | notification",
  "title": "…", "message": "…", "url": "/…",
  "entityType": "…", "entityId": "…", "eventId": "…"
}
```

Rules enforced server-side:
- `system` and `test` may only target the caller's own devices.
- `message` and `follow_request` may not target the caller.
- Title and message are trimmed and length-capped.
- The underlying event must exist, be recent (`PUSH_EVENT_FRESHNESS_WINDOW_SECONDS`), be
  visible to the recipient, and neither party may have blocked the other.
- **Idempotency:** one dispatch per event key. A repeat returns `200 { duplicate: true }`. A
  concurrent repeat returns `409 { inProgress: true }`.

| Status | Meaning |
|---|---|
| 200 | `{ success: true, delivered: n }`, or `{ suppressed: true, reason }` when policy suppresses delivery (not an error for the UI) |
| 400 / 401 / 403 | Validation, auth or targeting errors |
| 409 | Same event already being dispatched |
| 500 | Store or dispatch failure. Fails closed. |

Covered by `tests/unit/test_web_push_api_security.cjs` (70 checks).

## 3. Edge Function `send-web-push`

`supabase/functions/send-web-push/index.ts` (Deno). It uses `SUPABASE_SERVICE_ROLE_KEY`,
`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` from function secrets, and is an
alternative to the Next.js route for dispatch. Set the secrets with
`supabase secrets set …`. Never put them in client env files.

## 4. Edge Function `delete-account`

`POST ${SUPABASE_URL}/functions/v1/delete-account`. Clients call it with
`supabase.functions.invoke('delete-account', { body: { confirm: 'DELETE' } })`.

- **Auth:** the caller's access token. The account deleted is always the token's subject.
- **Body:** `{ "confirm": "DELETE" }`. Anything else returns 400.
- **Effect:** removes the caller's Storage files and `message_status` rows, then deletes the auth
  user. All other rows cascade. `content_reports` keeps reports with `reporter_id = NULL`.

| Status | Body |
|---|---|
| 200 | `{ "deleted": true, "filesRemoved": n }` |
| 400 | Missing confirmation |
| 401 | Missing or invalid token |
| 500 | Deletion failed. Nothing is reported as deleted. Retry is safe. |

## 5. Content reports (PostgREST)

`insert` into `content_reports` with `{ target_type, target_id, reason, details? }`.

- `target_type`: post | comment | profile | message | domain_message.
- `reason`: spam | harassment | hate | violence | sexual | self_harm | misinformation | impersonation | intellectual_property | other.
- **Errors:**
  - `23505`: already reported.
  - `P0002`: not available.
  - `22023`: own content.
  - `54000`: rate limited.

  `reportErrorMessage()` in `@sinc/shared` maps these to plain language.
- Members can `select` their own reports. No update or delete.

## 6. Socket gateway events (`backend/socket-gateway`)

Every handshake must send `auth: { token: <supabase access token> }`. If `userId` is also
sent, it must match the token.

| Client → server | Behavior |
|---|---|
| `conversation:join { conversationId }` | Joins only after a membership check through PostgREST with the caller's token. Otherwise emits `error`. |
| `conversation:leave { conversationId }` | Leaves the room. |
| `typing:start` / `typing:stop { conversationId }` | Relayed to the room only if the sender is in it. `userId` comes from the token. |
| `presence:query (ack)` | Returns `{ onlineUserIds }`. |
| `notification:send` | Disabled unless `SOCKET_ENABLE_CLIENT_NOTIFICATIONS=true`. |

| Server → client | Payload |
|---|---|
| `typing:status` | `{ conversationId, userId, isTyping, timestamp }` |
| `presence:update` | `{ userId, status: online \| offline, timestamp }` |
| `error` | `{ message }` |

`GET /health` returns `{ status: "ok" }`.
