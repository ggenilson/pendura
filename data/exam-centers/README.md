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

## Critical points and routes: placeholders

`porto-example.json` is a **placeholder** in the format of PENDURA.md §9.4: one GeoJSON file per
centre, with critical points and `kind: "route"` LineString features. Coordinates, routes,
distances and durations are not real. They only load in development builds (`__DEV__`).

Do not add real critical points or exam routes until a local instructor has validated them
(`TODO(instrutor)`). Until then the official centres show on the map with their address and a
note that critical points are being prepared.

Files use the `.json` extension so Metro bundles them; the point files are GeoJSON.
