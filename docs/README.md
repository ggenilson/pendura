# Reference documents

Official sources to consult when unsure about rules, the exam or the tutor regime. **Prefer these over memory.** Cite the article when you use them in app content.

## `docs/legislacao/` — Portuguese law (plain text, consolidated versions from Diário da República, fetched 27 Nov 2026)
Laws and regulations are not protected by copyright (CDADC art. 7.º), so their text can be used in app content and in the assistant's RAG corpus.

| File | What it is | Use it for |
|---|---|---|
| `codigo-da-estrada-consolidado.txt` | Highway Code (DL 114/94, consolidated, last change 2025-03-12) | Traffic rules, priorities, speed, overtaking, parking, fines — explanations of theory answers |
| `regulamento-sinalizacao-transito-consolidado.txt` | Traffic Signs Regulation (DR 22-A/98, consolidated, last change 2021-08-24) | Meaning of every sign (A, B, C, D… codes), road markings (M1, M2…), traffic lights, officers' signals |
| `regulamento-habilitacao-legal-conduzir-rhlc-consolidado.txt` | Driving Licence Regulation (DL 138/2012, consolidated, last change 2026-06-08) | Theory and practical exam rules, causes of failure (art. 60.º), learner licence |
| `regime-juridico-ensino-conducao-lei-14-2014-consolidado.txt` | Driving Teaching Law (Lei 14/2014, as amended by DL 112/2026) | Tutor regime (art. 7.º), school obligations |
| `portaria-185-2015-ensino-conducao-consolidado.txt` | Teaching regulation (Portaria 185/2015) | Tutor practice rules (art. 9.º: common road-safety module first, car sticker, handbrake reachable by tutor), minimum hours, simulators |
| `portaria-302-2026-tutor.txt` | Portaria 302/2026/1 (20 Jul 2026) | Latest tutor-regime procedures (e.g. no minimum hours/km with a tutor) — page text may be partial; check the source URL |

The 2026 tutor amendment changed Lei 14/2014; the Highway Code consolidated text predates it. When rules conflict, the most recent diploma wins.

## `docs/imt/` — IMT material (git-ignored, large PDFs)
| Path | What it is |
|---|---|
| `imt-perguntas-condutores-01..14.pdf` | Official theory question bank (no answers) → parsed into `data/theory/questions.json` |
| `imt-relatorio-prova-pratica.pdf` | Official practical-exam evaluation grid → summarised in `docs/imt-exam-reference.md` |
| `estudo/manual-eco-conducao-2025.pdf` | IMT eco-driving manual → "Condução ecológica" lessons |
| `estudo/sinalizacao-passagens-de-nivel-2025.pdf` | Level-crossing signage guide |
| `estudo/pedido-de-exame-de-conducao-mod2.pdf` | Exam request form (process explanation) |
| `estudo/categorias-cartas-de-conducao.jpg` | Licence categories infographic |
| `taxas-aprovacao/escolas-2015..2021.pdf` | Pass rates per driving school (B2B data, school pages) |
| `taxas-aprovacao/provas-praticas-cat-b-*-2011.pdf` | 2011 practical exam statistics |
| `estatisticas/*.pdf` | Licences issued (2025) and valid licence holders (2024) |

Not available online: IMT's "Manual do Ensino da Condução" (category B topic sheets). Can be requested at manualensinoconducao@imtt.pt.

## Other docs
- `imt-exam-reference.md` — practical exam grid, theory bank structure, legal notes on reusing IMT material.
