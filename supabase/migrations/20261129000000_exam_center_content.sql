-- Critical points and practice routes are served from the database (PENDURA.md §4.4), so they can
-- be added or corrected without an app release. The app fetches one centre at a time through
-- exam_center_content() and caches it for offline use. Content is added with
-- scripts/exam-centers/to-sql.mjs once a local instructor has validated it.

alter table public.critical_points
  add column name_en text,
  add column description_en text,
  add column tip_en text,
  add column sort int not null default 0;

alter table public.training_routes
  add column name_en text;

-- The same GeoJSON shape as the curated files in data/exam-centers (§9.4), so the app has one parser.
create or replace function public.exam_center_content(p_slug text)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with center as (
    select id from public.exam_centers where slug = p_slug and active
  )
  select jsonb_build_object(
    'type', 'FeatureCollection',
    'features',
    coalesce((
      select jsonb_agg(jsonb_build_object(
        'type', 'Feature',
        'id', p.id,
        'geometry', extensions.st_asgeojson(p.location)::jsonb,
        'properties', jsonb_build_object(
          'kind', 'point', 'type', p.type, 'stage', p.stage,
          'name', p.name, 'name_en', p.name_en,
          'description', p.description, 'description_en', p.description_en,
          'tip', p.tip, 'tip_en', p.tip_en
        )
      ) order by p.sort, p.name)
      from public.critical_points p join center on center.id = p.exam_center_id
    ), '[]'::jsonb)
    ||
    coalesce((
      select jsonb_agg(jsonb_build_object(
        'type', 'Feature',
        'id', r.id,
        'geometry', extensions.st_asgeojson(r.geometry)::jsonb,
        'properties', jsonb_build_object(
          'kind', 'route', 'name', r.name, 'name_en', r.name_en,
          'distanceM', r.distance_m, 'durationS', r.duration_s, 'pointIds', to_jsonb(r.point_ids)
        )
      ) order by r.name)
      from public.training_routes r join center on center.id = r.exam_center_id
    ), '[]'::jsonb)
  );
$$;

revoke all on function public.exam_center_content(text) from public, anon;
grant execute on function public.exam_center_content(text) to authenticated;
