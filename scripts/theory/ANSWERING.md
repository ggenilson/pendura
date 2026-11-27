# Answering the IMT theory questions (category B)

Instructions for the agents that suggest answers for `data/theory/batches/batch-NNN.json`.
Answers are **AI suggestions**. An instructor reviews them before they count as verified.

## Input
Each batch is a JSON array of up to 100 questions:
`{ id, text, options: [{key, text}], image, topics }`.
`image` is a path relative to the repo root. **Every question depends on its image** (a sign, a road scene, a dashboard light), so look at the image before answering.

## Sources (prefer these over memory)
Repo root: `/Users/genilsonaraujo/Documents/Wealth/pendura`. Search the law texts with grep:
- `docs/legislacao/codigo-da-estrada-consolidado.txt`: Highway Code (CE). Covers priority, speed, overtaking, parking, lights, motorways, alcohol and fines.
- `docs/legislacao/regulamento-sinalizacao-transito-consolidado.txt`: Traffic Signs Regulation (RST). Gives the meaning of every sign (A1a…, B1…, C1…, D…, H…), road marking (M1…), light and officer signal.
- `docs/legislacao/regulamento-habilitacao-legal-conduzir-rhlc-consolidado.txt`: Driving Licence Regulation (RHLC). Covers licences and exams.

Key facts to apply (CE, current version):
- **General speed limits for light cars:**

  | Road | Limit |
  |---|---|
  | Inside towns | 50 km/h |
  | Outside towns | 90 km/h |
  | Roads reserved for cars | 100 km/h |
  | Motorways | 120 km/h, min 50 km/h |

- **The speed table in CE art. 27.º n.º 1 is missing** from the text file: it says "(ver documento original)". Use the limits above for light cars. For other vehicles, towing, and special limits for new drivers, give your best answer, but cap the confidence at 0.8 unless the question itself makes it clear.
- **Alcohol (BAC), CE art. 81.º (checked):** a driver is under the influence at 0.5 g/l or more. The limit is 0.2 g/l for drivers in their probationary period and for emergency, school transport, taxi, TVDE, heavy and dangerous goods drivers. Fines go up at 0.8 g/l (0.5 for those groups). 1.2 g/l or more is a crime. 1 mg/l of breath equals 2.3 g/l of blood.
- **Speeding fines, CE art. 27.º n.º 2 (light car or motorcycle; checked):**

  | Over the limit (in town / outside town) | Fine |
  |---|---|
  | up to 20 / up to 30 km/h | €60–300 |
  | +20–40 / +30–60 km/h | €120–600 |
  | +40–60 / +60–80 km/h | €300–1500 |
  | more than +60 / +80 km/h | €500–2500 |

  The minimum on motorways is 50 km/h.

When a fact is not listed above, **look it up**, especially for numbers, distances and fines. Do not guess from memory.

## Output
Write `data/theory/answers/batch-NNN.json` (same NNN as the input) as one JSON object keyed by question id:
```json
{
  "fb9cd1182415": {
    "answer": "a",
    "confidence": 0.95,
    "explanation": "Na visão em túnel perde-se a visão periférica (lateral); a visão central mantém-se.",
    "legal_reference": null
  }
}
```

### Fields
- **`answer`:** the option key.
- **`confidence`:** 0–1. Use 0.95 or more only when you are sure (the law text confirms it, or the image is unambiguous). Use 0.6–0.85 when it is likely but you are unsure. Use below 0.6 when you are guessing; these go first in the instructor's review.
- **`explanation`:** **European Portuguese (pt-PT, never pt-BR)**, 1–2 short sentences that say *why*, addressed to the learner. Use "tu" forms only if needed; a neutral form is better. No emojis.
- **`legal_reference`:** for example `"CE art. 27.º"` or `"RST art. 21.º, sinal B2"`, or null when there isn't a clear one. Only cite an article you actually checked.

## Rules
- Answer every question in the batch.
- Write the file incrementally, at least every 20 questions, so the work survives interruptions. If the output file already exists, keep its entries and continue from the missing ids.
- Some questions repeat with small variations, and many share one image. Stay consistent across them.
- If the image is unreadable or the question seems broken (parsing error), still give your best answer with confidence ≤ 0.4, and start the explanation with "[verificar]".
- When finished, check that the file parses and has one entry per input id.
