#!/usr/bin/env node
// Moderation console for SINC content reports (App Store 1.2 / Google Play UGC: act on reports quickly).
//
//   node scripts/moderation.mjs list [--all]                 open + reviewing reports, oldest first
//   node scripts/moderation.mjs show <report-id>             the report and the reported content
//   node scripts/moderation.mjs dismiss <report-id> [note]   no violation
//   node scripts/moderation.mjs remove <report-id> [note]    delete the reported content, mark actioned
//   node scripts/moderation.mjs suspend <report-id> <days> [note]   also ban the author for N days
//   node scripts/moderation.mjs block-term "<phrase>" [category]    add to the server-side text filter
//
// Uses NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SECRET_KEY from .env (service role: bypasses RLS).
// Commands that change data ask for confirmation unless --yes is passed. Never commit .env.
import fs from 'node:fs';
import readline from 'node:readline/promises';
import { createClient } from '@supabase/supabase-js';

const envText = ['.env', '.env.local'].filter((f) => fs.existsSync(f)).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
const env = (k) => (envText.match(new RegExp(`^${k}\\s*=\\s*"?([^"\\r\\n]+)"?`, 'm')) || [])[1];
const url = env('NEXT_PUBLIC_SUPABASE_URL');
const key = env('SUPABASE_SECRET_KEY') || env('SUPABASE_SERVICE_ROLE_KEY');
if (!url || !key) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env');
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const [cmd, ...args] = process.argv.slice(2).filter((a) => a !== '--yes' && a !== '--all');
const yes = process.argv.includes('--yes');
const project = new URL(url).hostname.split('.')[0];

const TABLE = { post: ['posts', 'user_id', 'content'], comment: ['post_comments', 'user_id', 'content'], message: ['messages', 'sender_id', 'content'], domain_message: ['domain_messages', 'user_id', 'content'], update: ['updates', 'user_id', 'content'], profile: ['profiles', 'id', 'bio'] };

async function confirm(question) {
  if (yes) return true;
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(`${question} [project ${project}] (y/N) `);
  rl.close();
  return answer.trim().toLowerCase() === 'y';
}

async function getReport(id) {
  const { data, error } = await db.from('content_reports').select('*').eq('id', id).maybeSingle();
  if (error || !data) throw new Error(error?.message || `No report ${id}`);
  return data;
}

async function getTarget(r) {
  const [table, , col] = TABLE[r.target_type] || [];
  if (!table) return null;
  const { data } = await db.from(table).select(`id, ${col}`).eq('id', r.target_id).maybeSingle();
  return data ? { table, text: data[col] } : { table, text: null };
}

async function resolve(r, status, note) {
  const { error } = await db.from('content_reports').update({ status, resolution_note: note || null, reviewed_at: new Date().toISOString() }).eq('id', r.id);
  if (error) throw error;
}

const actions = {
  async list() {
    let q = db.from('content_reports').select('id, target_type, reason, details, status, created_at, target_user_id').order('created_at', { ascending: true }).limit(100);
    if (!process.argv.includes('--all')) q = q.in('status', ['open', 'reviewing']);
    const { data, error } = await q;
    if (error) throw error;
    if (!data.length) return console.log('No reports to review.');
    for (const r of data) {
      const hours = ((Date.now() - new Date(r.created_at).getTime()) / 3.6e6).toFixed(1);
      console.log(`${r.id}  ${r.status.padEnd(9)} ${r.target_type.padEnd(14)} ${r.reason.padEnd(12)} ${hours}h old${Number(hours) > 24 ? '  ⚠ over 24 h' : ''}`);
    }
  },
  async show(id) {
    const r = await getReport(id);
    const t = await getTarget(r);
    console.log(JSON.stringify({ ...r, content: t?.text ?? '(content no longer exists)' }, null, 2));
  },
  async dismiss(id, ...note) {
    const r = await getReport(id);
    if (!(await confirm(`Dismiss report ${id}?`))) return;
    await resolve(r, 'dismissed', note.join(' '));
    console.log('Dismissed.');
  },
  async remove(id, ...note) {
    const r = await getReport(id);
    const [table] = TABLE[r.target_type] || [];
    if (!table || r.target_type === 'profile') throw new Error('Profiles are not deleted here; use suspend.');
    if (!(await confirm(`Delete the reported ${r.target_type} ${r.target_id} and mark the report actioned?`))) return;
    const { error } = await db.from(table).delete().eq('id', r.target_id);
    if (error) throw error;
    await resolve(r, 'actioned', note.join(' ') || 'Content removed');
    console.log('Content removed; report actioned.');
  },
  async suspend(id, days, ...note) {
    const r = await getReport(id);
    const n = Number(days);
    if (!r.target_user_id || !Number.isFinite(n) || n <= 0) throw new Error('Usage: suspend <report-id> <days> [note]');
    if (!(await confirm(`Ban member ${r.target_user_id} for ${n} day(s)?`))) return;
    const { error } = await db.auth.admin.updateUserById(r.target_user_id, { ban_duration: `${Math.round(n * 24)}h` });
    if (error) throw error;
    await resolve(r, 'actioned', note.join(' ') || `Author suspended for ${n} day(s)`);
    console.log('Member suspended; report actioned.');
  },
  async 'block-term'(phrase, category = 'other') {
    const term = (phrase || '').trim().toLowerCase();
    if (term.length < 2) throw new Error('Usage: block-term "<phrase>" [spam|scam|sexual|hate|violence|other]');
    if (!(await confirm(`Add "${term}" (${category}) to the content filter?`))) return;
    const { error } = await db.from('moderation_blocked_terms').upsert({ term, category });
    if (error) throw error;
    console.log('Added. New posts, comments, stories and channel messages containing it are refused.');
  },
};

const run = actions[cmd];
if (!run) {
  console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).map((l) => l.slice(3)).join('\n'));
  process.exit(cmd ? 1 : 0);
}
run(...args).catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
