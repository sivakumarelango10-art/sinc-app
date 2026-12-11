# Database

Supabase Postgres 17. The SQL files in `supabase/migrations/` are the **only** owner of the
schema. Prisma (`backend/api/prisma`) may read the schema but must never migrate it; its
migrate and push scripts are deliberately disabled.

## Migrations

| File | What it does |
|---|---|
| `00000000000000_baseline_from_production.sql` | Snapshot of the production schema: tables, FKs, base functions. |
| `20261026000001_missing_persistence_tables.sql` | Tables the app used but the baseline lacked. |
| `20261026000002_intended_access_rules.sql` | First RLS policy set. |
| `20261026000003_schema_fixes_and_performance_rules.sql` | `is_blocked`, `can_view_user_content`, `can_view_post`; policies rewritten with `(select auth.uid())`. |
| `20261026000004_auth_signup_trigger.sql` | `handle_new_user()` trigger: profile row plus private-details row on sign-up. |
| `20261026000005_storage_buckets_and_policies.sql` | `avatars`, `post-media`, `updates-media` buckets and object policies. |
| `20261026000006_blocked_users_security_definer.sql` | Block helpers. |
| `20261026000007_rls_insert_returning_fix.sql` | Notification event validation; INSERT…RETURNING fixes. |
| `20261211000001_fix_signup_username.sql` | **New.** Username lowercasing and collision retry; reads `full_name`. |
| `20261211000002_secure_conversation_membership.sql` | **New, security.** DM creation RPC; removes self-join policies. |
| `20261211000003_follow_request_status_integrity.sql` | **New, security.** Only the profile owner can accept follow requests. |
| `20261211000004_content_reports_and_account_deletion.sql` | **New.** `content_reports` table, validation trigger and RLS; `storage_objects_for_user()` for account deletion. |

All four new migrations apply cleanly on a fresh local stack. None of them has been applied to production.

## Tables (30, all with RLS enabled)

| Area | Tables |
|---|---|
| Identity | `profiles` (public profile, `is_private`), `user_private_details` (owner-only: email, DOB, gender, location), `user_domains`, `verification_requests` |
| Profile sections | `profile_experience`, `profile_education`, `profile_projects`, `profile_certifications`, `profile_achievements`, `profile_item_updates` |
| Content | `posts` (`domain`, `post_type`, `image_url` legacy JSON array, `video_url`), `post_media`, `post_comments`, `post_likes`, `post_saves`, `post_shares` |
| Stories | `updates` (expiring), `update_views` |
| Social graph | `follow_requests` (`pending` / `accepted` / `rejected`), `blocked_users` |
| Messaging | `conversations` (`last_message_id`), `conversation_members`, `messages`, `message_status` |
| Communities | `domains`, `domain_messages` (`domain_id`, `channel_id`: general / doubt / work_job) |
| Notifications | `notifications` (`recipient_id`, `actor_id`, `type`, `entity_type`, `entity_id`, `is_read`), `push_subscriptions`, `push_idempotency_keys` |
| Moderation | `content_reports` (`target_type`, `target_id`, `target_user_id`, `reason`, `details`, `status`); see `MODERATION.md` |

**Foreign-key names used by client embeds** (renaming one breaks queries):
- `posts_user_id_fkey`
- `post_comments_user_id_fkey`
- `conversation_members_user_id_fkey`
- `messages_sender_id_fkey`
- `domain_messages_user_fkey`

## Functions

| Function | Kind | Purpose |
|---|---|---|
| `handle_new_user()` | trigger, SECURITY DEFINER | Creates the profile and private-details rows on sign-up. |
| `is_member_of(_conversation_id, _user_id)` | SECURITY DEFINER | Membership check used by messaging policies. **Argument order matters.** |
| `is_blocked(a, b)` | SECURITY DEFINER | True if either user blocked the other. |
| `can_view_user_content(viewer, author)` | SECURITY DEFINER | Author, or not blocked and (public profile or accepted follower). |
| `can_view_post(viewer, post)` | SECURITY DEFINER | Post visibility. |
| `is_valid_notification_event(...)` | SECURITY DEFINER | A notification must reference a real event by the actor. |
| `get_my_blocked_users()` | SECURITY DEFINER | Blocks list for the caller. |
| `get_or_create_direct_conversation(other)` | SECURITY DEFINER RPC | The only way to create a DM. |
| `content_reports_before_insert()` | trigger, SECURITY DEFINER | Forces reporter and status, resolves the owner, checks visibility, self-report and rate limit. |
| `storage_objects_for_user(user)` | SECURITY DEFINER, service role only | Lists a user's Storage objects for the `delete-account` function. |
| `set_follow_request_accepted_at()`, `update_posts_updated_at()` | triggers | Timestamps. |

All SECURITY DEFINER functions set `search_path`. Execute rights are revoked from `PUBLIC` and granted to `authenticated` / `service_role` as needed.

## Access model, in brief

- **Profiles:** visible to signed-in users unless blocked. Content of private profiles is visible only to accepted followers.
- **Posts and comments:** gated by `can_view_post`. Writes are bound to `auth.uid()`.
- **Messages:** visible only to conversation members, hiding senders the viewer blocked.
- **Notifications:** visible to and updatable by the recipient only. Inserts require a valid event.
- **Push tables:** owner rows for subscriptions; idempotency keys are service-role only.

Details and open items: `SECURITY-AUDIT.md`.

## Local workflow

```bash
npm run db:start        # applies all migrations
npm run db:seed         # local sample accounts and posts (random password -> .env.local)
npm run db:reset        # rebuild the local DB from scratch (local data only)
npm run db:types        # regenerate packages/shared/src/types/database.ts
npm run test:db         # RLS tests (conversations, follows, reports), mobile query check, account deletion end-to-end
```

Seed accounts (local only): `ada@sinc.test`, `grace@sinc.test` and `linus@sinc.test`. `npm run db:seed`
sets a new random password on every run and writes it to the gitignored `.env.local` as
`SINC_SEED_PASSWORD`. Test scripts create their own accounts with random passwords through the
local admin API (`scripts/local-supabase.mjs`), so no credential is stored in the repository.

## Writing a migration

1. Name it `supabase/migrations/<UTC timestamp>_<what>.sql`. Never edit an applied migration.
2. Make it idempotent where possible (`IF NOT EXISTS`, `CREATE OR REPLACE`, `DROP POLICY IF EXISTS` then `CREATE POLICY`).
3. New tables: `ALTER TABLE … ENABLE ROW LEVEL SECURITY` plus explicit policies in the same file.
4. Remember that permissive policies are OR-ed. One loose policy defeats every strict one for that command.
5. Add an assertion to `tests/db/*.sql` for every access rule you add or change.
6. `npm run db:reset && npm run test:db && npm run db:types`.
