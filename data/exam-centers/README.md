# Exam centres

## `centers.json`: official list (real data)

The 31 driving exam centres in Portugal (18 IMT, 13 private), taken from two IMT documents:

- "Localização dos Centros de Exames do IMT, I.P." (24.04.2026). Name, address and the
  **official GPS coordinates** come from this document (`coords: "official"`).
- "Centros de Exame de Condução Privados" (30.04.2021). Name, operator and address come from this
  document. It has no coordinates, so they were geocoded from the address with OpenStreetMap
  Nominatim and are marked `coords: "approximate"`. The app shows them as approximate.

The `sources` block in the file names both documents. If IMT publishes a new list, update the
file and regenerate the Supabase migration (`supabase/migrations/*_exam_centers.sql`). That
migration seeds `public.exam_centers` with the same slugs, so a learner's centre can sync.

## Critical points and routes

The app reads critical points and practice routes **from Supabase** (`critical_points`,
`training_routes`, served by `exam_center_content(slug)`; migration `*_exam_center_content.sql`)
and caches them on the phone for offline use. New or corrected points reach every phone without
an app release.

Do not add real critical points or exam routes until a local instructor has validated them
(`TODO(instrutor)`). Until then official centres show on the map with their address and a note
that critical points are being prepared.

To publish validated points for a centre:

1. Prepare one GeoJSON file in the format of PENDURA.md §9.4 (points, plus `LineString` routes
   with `pointIds` in driving order), or review a research file (`research/*.candidates.geojson`)
   in geojson.io and set `"validated": true`, a `name`, a `tip` and an app `type` on each point to keep.
2. `node scripts/exam-centers/to-sql.mjs <file> <centre-slug>` writes a migration that replaces that
   centre's points and routes. Unvalidated candidates are skipped. Ids are stable per slug + feature id.
3. Fill in who validated the data at the top of the migration, then `supabase db push`.

`porto-example.json` is a **placeholder** in the same format. Coordinates, routes, distances and
durations are not real. It loads only in development builds (`__DEV__`) and the Maestro flows use it.

Files use the `.json` extension so Metro bundles them; the point files are GeoJSON.
