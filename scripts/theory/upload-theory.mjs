// Uploads the parsed IMT theory question bank to Supabase:
//   - images → storage bucket 'theory-images'
//   - questions + options → public.theory_questions / public.theory_options
//
// Run from the repo root (after `supabase db push`):
//   SUPABASE_URL=https://<ref>.supabase.co SUPABASE_SERVICE_ROLE_KEY=... node scripts/theory/upload-theory.mjs
//
// The service role key is a secret: keep it in your shell or a git-ignored .env, never in the app or the repo.
// Safe to re-run: uses upsert. Never overwrites answers that are already 'ai_suggested' or 'verified'.

import { createClient } from '@supabase/supabase-js';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}
const supabase = createClient(url, key, { auth: { persistSession: false } });

const ROOT = 'data/theory';
const questions = JSON.parse(await readFile(path.join(ROOT, 'questions.json'), 'utf8'));
const onlyB = process.argv.includes('--only-b');
const list = onlyB ? questions.filter((q) => q.applies_to_b) : questions;

// 1) Images
const imageFiles = new Set(list.map((q) => q.image).filter(Boolean));
const existing = new Set();
for (let offset = 0; ; offset += 1000) {
  const { data, error } = await supabase.storage.from('theory-images').list('', { limit: 1000, offset });
  if (error) throw error;
  data.forEach((f) => existing.add(f.name));
  if (data.length < 1000) break;
}
let uploaded = 0;
const pending = [...imageFiles].filter((f) => !existing.has(f));
const CONCURRENCY = 8;
for (let i = 0; i < pending.length; i += CONCURRENCY) {
  await Promise.all(
    pending.slice(i, i + CONCURRENCY).map(async (file) => {
      const body = await readFile(path.join(ROOT, 'images', file));
      const { error } = await supabase.storage
        .from('theory-images')
        .upload(file, body, { contentType: file.endsWith('.png') ? 'image/png' : 'image/jpeg', upsert: false });
      if (error && !String(error.message).includes('exists')) throw error;
      uploaded++;
    }),
  );
  process.stdout.write(`\rimages ${uploaded}/${pending.length}`);
}
console.log(`\nimages done (${existing.size} already there)`);

// 2) Questions (without touching answer fields of rows that already have answers)
const { data: answered, error: aerr } = await supabase
  .from('theory_questions')
  .select('id')
  .neq('answer_status', 'unknown');
if (aerr) throw aerr;
const hasAnswer = new Set((answered ?? []).map((r) => r.id));

const BATCH = 500;
for (let i = 0; i < list.length; i += BATCH) {
  const chunk = list.slice(i, i + BATCH);
  const rows = chunk.map((q) => {
    const row = {
      id: q.id,
      text: q.text,
      image_path: q.image,
      topics: q.topics,
      applies_to_b: q.applies_to_b,
      other_categories: q.other_categories,
      sources: q.sources,
      updated_at: new Date().toISOString(),
    };
    if (!hasAnswer.has(q.id) && q.correct_option) {
      row.correct_option = q.correct_option;
      row.answer_status = q.answer_status;
      row.explanation = q.explanation;
    }
    return row;
  });
  const { error } = await supabase.from('theory_questions').upsert(rows, { onConflict: 'id' });
  if (error) throw error;
  const options = chunk.flatMap((q) => q.options.map((o) => ({ question_id: q.id, key: o.key, text: o.text })));
  const { error: oerr } = await supabase.from('theory_options').upsert(options, { onConflict: 'question_id,key' });
  if (oerr) throw oerr;
  console.log(`questions ${Math.min(i + BATCH, list.length)}/${list.length}`);
}
console.log('Done.');
