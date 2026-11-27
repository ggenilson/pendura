// Drafts the correct answer + a short pt-PT explanation for each theory question using Claude (vision),
// because IMT publishes the questions but not the answers.
// Results are written back to data/theory/questions.json with answer_status = 'ai_suggested'.
// They MUST be reviewed by a certified instructor before being marked 'verified'.
//
// Run from the repo root:
//   ANTHROPIC_API_KEY=... node scripts/theory/suggest-answers.mjs [--limit 50] [--only-b]
// Resumable: skips questions that already have an answer. Then run upload-theory.mjs.

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const apiKey = process.env.ANTHROPIC_API_KEY;
if (!apiKey) {
  console.error('Set ANTHROPIC_API_KEY.');
  process.exit(1);
}
const MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-5-5';
const ROOT = 'data/theory';
const file = path.join(ROOT, 'questions.json');
const questions = JSON.parse(await readFile(file, 'utf8'));
const args = process.argv.slice(2);
const limit = args.includes('--limit') ? Number(args[args.indexOf('--limit') + 1]) : Infinity;
const onlyB = args.includes('--only-b');

const SYSTEM = `És um instrutor de condução certificado em Portugal, especialista no Código da Estrada português em vigor.
Recebes uma pergunta oficial do exame teórico do IMT, a imagem associada e as opções de resposta.
Responde APENAS com JSON: {"correct_option":"a|b|c|d","confidence":0-1,"explanation":"1-2 frases em português de Portugal","legal_reference":"artigo do Código da Estrada ou null"}.
Se a imagem ou a pergunta forem ambíguas, baixa a confiança. Não inventes artigos: se não tiveres a certeza, usa null.`;

let done = 0;
for (const q of questions) {
  if (done >= limit) break;
  if (q.correct_option || (onlyB && !q.applies_to_b)) continue;
  const content = [];
  if (q.image) {
    const img = await readFile(path.join(ROOT, 'images', q.image));
    content.push({
      type: 'image',
      source: { type: 'base64', media_type: q.image.endsWith('.png') ? 'image/png' : 'image/jpeg', data: img.toString('base64') },
    });
  }
  content.push({
    type: 'text',
    text: `Pergunta: ${q.text}\n${q.options.map((o) => `${o.key}) ${o.text}`).join('\n')}`,
  });

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: MODEL, max_tokens: 400, system: SYSTEM, messages: [{ role: 'user', content }] }),
  });
  if (!res.ok) {
    console.error(q.id, res.status, await res.text());
    if (res.status === 429) await new Promise((r) => setTimeout(r, 20000));
    continue;
  }
  const data = await res.json();
  try {
    const json = JSON.parse(data.content[0].text.match(/\{[\s\S]*\}/)[0]);
    if (!q.options.some((o) => o.key === json.correct_option)) throw new Error('invalid option');
    q.correct_option = json.correct_option;
    q.explanation = json.explanation;
    q.legal_reference = json.legal_reference ?? null;
    q.ai_confidence = json.confidence;
    q.answer_status = json.confidence >= 0.8 ? 'ai_suggested' : 'disputed';
    done++;
    if (done % 25 === 0) await writeFile(file, JSON.stringify(questions, null, 1));
    process.stdout.write(`\r${done} answered`);
  } catch (e) {
    console.error('\nparse failed', q.id, e.message);
  }
}
await writeFile(file, JSON.stringify(questions, null, 1));
console.log(`\nDone: ${done}. Review 'disputed' ones first, then have an instructor verify a sample.`);
