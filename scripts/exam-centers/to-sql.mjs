#!/usr/bin/env node
/**
 * Turns a curated exam-centre GeoJSON file (PENDURA.md §9.4) into a Supabase migration that
 * replaces that centre's critical points and practice routes.
 *
 *   node scripts/exam-centers/to-sql.mjs data/exam-centers/imt-porto.json imt-porto
 *
 * The slug must exist in public.exam_centers (see data/exam-centers/centers.json). Ids are
 * derived from slug + feature id, so re-running with the same file keeps the same uuids and
 * sessions that used a route stay linked to it. Only use instructor-validated data.
 *
 * Research files (data/exam-centers/research/*.candidates.geojson) work too: only features
 * marked `"validated": true` are imported, `suggested_stage` and `note_pt` fill in for `stage`
 * and `description`, and each point still needs a `name`, a `tip` and one of the app's types.
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [file, slug] = process.argv.slice(2);
if (!file || !slug) {
  console.error('Usage: node scripts/exam-centers/to-sql.mjs <file.json> <centre-slug>');
  process.exit(1);
}

const TYPES = [
  'multi_lane_roundabout', 'mini_roundabout', 'uncontrolled_junction', 'uphill_stop',
  'dangerous_crossing', 'hidden_sign', 'road_narrowing', 'school_zone',
];
const fail = (msg) => {
  console.error(msg);
  process.exit(1);
};
const centers = JSON.parse(readFileSync(new URL('../../data/exam-centers/centers.json', import.meta.url), 'utf8')).centres;
if (!centers.some((c) => c.id === slug)) {
  console.error(`Unknown centre slug "${slug}". Use an id from data/exam-centers/centers.json.`);
  process.exit(1);
}

const geo = JSON.parse(readFileSync(file, 'utf8'));
// Candidate files carry `validated`; curated files (§9.4) are validated as a whole.
const isCandidates = geo.features.some((f) => f.properties && 'validated' in f.properties);
const skipped = isCandidates ? geo.features.filter((f) => f.properties?.validated !== true).length : 0;
if (isCandidates) geo.features = geo.features.filter((f) => f.properties?.validated === true);
if (!geo.features.length) fail('Nothing to import: no feature is marked "validated": true.');
const uuid = (id) => {
  const h = createHash('md5').update(`${slug}:${id}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};
const q = (v) => (v === undefined || v === null || v === '' ? 'null' : `'${String(v).replaceAll("'", "''")}'`);
const haversine = ([lng1, lat1], [lng2, lat2]) => {
  const r = (d) => (d * Math.PI) / 180;
  const h = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lng2 - lng1) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
};

const center = `(select id from public.exam_centers where slug = ${q(slug)})`;
const points = [];
const routes = [];
geo.features.forEach((f, index) => {
  const raw = f.properties ?? {};
  const p = {
    ...raw,
    type: raw.type ?? raw.candidate_type,
    stage: raw.stage ?? raw.suggested_stage,
    description: raw.description ?? raw.note_pt,
  };
  const id = String(f.id ?? raw.osm_ref ?? index);
  if (f.geometry?.type === 'Point') {
    if (!TYPES.includes(p.type)) fail(`Point ${id}: type must be one of ${TYPES.join(', ')}`);
    for (const key of ['name', 'description', 'tip']) if (!p[key]) fail(`Point ${id}: missing "${key}"`);
    const stage = Number(p.stage);
    if (!(stage >= 1 && stage <= 8)) fail(`Point ${id}: stage must be 1–8`);
    const [lng, lat] = f.geometry.coordinates;
    points.push(
      `  (${q(uuid(id))}, ${center}, ${q(p.type)}, ${q(p.name)}, ${q(p.name_en)}, ${q(p.description)}, ${q(p.description_en)}, ` +
        `${q(p.tip)}, ${q(p.tip_en)}, ${stage}, extensions.st_setsrid(extensions.st_makepoint(${lng}, ${lat}), 4326)::extensions.geography, ${points.length})`,
    );
  } else if (f.geometry?.type === 'LineString') {
    if (!p.name) fail(`Route ${id}: missing "name"`);
    const coords = f.geometry.coordinates;
    let distance = Number(p.distanceM) || 0;
    if (!distance) for (let i = 1; i < coords.length; i += 1) distance += haversine(coords[i - 1], coords[i]);
    // Without a curated duration, assume an urban average of 25 km/h.
    const duration = Number(p.durationS) || Math.round(distance / (25 / 3.6));
    const pointIds = (p.pointIds ?? []).map((pid) => uuid(String(pid)));
    const line = coords.map(([lng, lat]) => `${lng} ${lat}`).join(', ');
    routes.push(
      `  (${q(uuid(id))}, ${center}, ${q(p.name)}, ${q(p.name_en)}, ${Math.round(distance)}, ${duration}, ` +
        `extensions.st_geogfromtext('SRID=4326;LINESTRING(${line})'), array[${pointIds.map(q).join(', ')}]::uuid[])`,
    );
  }
});

const sql = `-- Critical points and practice routes for ${slug}, generated from ${file}.
-- Validated by: TODO(instrutor) name the instructor who checked this data.

delete from public.training_routes where exam_center_id = ${center};
delete from public.critical_points where exam_center_id = ${center};
${points.length ? `
insert into public.critical_points (id, exam_center_id, type, name, name_en, description, description_en, tip, tip_en, stage, location, sort) values
${points.join(',\n')};
` : ''}${routes.length ? `
insert into public.training_routes (id, exam_center_id, name, name_en, distance_m, duration_s, geometry, point_ids) values
${routes.join(',\n')};
` : ''}`;

const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
const out = join('supabase', 'migrations', `${stamp}_points_${slug.replaceAll('-', '_')}.sql`);
writeFileSync(out, sql);
console.log(`${points.length} points, ${routes.length} routes → ${out}${skipped ? ` (${skipped} unvalidated skipped)` : ''}`);
