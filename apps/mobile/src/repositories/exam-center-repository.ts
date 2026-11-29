import { CRITICAL_POINT_TYPES, isStageNumber, type CriticalPointType } from '@pendura/shared';

import officialCenters from '@data/exam-centers/centers.json';
import portoExample from '@data/exam-centers/porto-example.json';

import { currentLanguage } from '@/i18n';
import { db } from '@/lib/db';
import { supabase } from '@/lib/supabase';
import type { Language } from '@/i18n/language';
import type { CriticalPoint, ExamCenter, TrainingRoute } from '@/models/exam-center';

/** Curated GeoJSON per exam centre (§4.4, §9.4). v1 ships them in the bundle. */
interface CenterFile {
  examCenter: { id: string; name: string; name_en?: string; district: string; lat: number; lng: number; placeholder?: boolean };
  features: {
    id?: string | number;
    geometry: { type: string; coordinates: unknown };
    properties: Record<string, unknown>;
  }[];
}

const isPointType = (value: unknown): value is CriticalPointType =>
  typeof value === 'string' && (CRITICAL_POINT_TYPES as readonly string[]).includes(value);

/** User-facing fields are pt-PT, with optional `<field>_en` translations. */
const localized = (props: Record<string, unknown>, field: string, language: Language) =>
  String((language === 'en' ? props[`${field}_en`] : undefined) ?? props[field] ?? '');

type Feature = CenterFile['features'][number];
export type CenterContent = Pick<ExamCenter, 'points' | 'routes'>;

/** Points and routes from GeoJSON features: the curated files and Supabase share this shape. */
function parseFeatures(features: Feature[], language: Language): CenterContent {
  const points: CriticalPoint[] = [];
  const routes: TrainingRoute[] = [];
  features.forEach((feature, index) => {
    const p = feature.properties;
    const id = String(feature.id ?? index);
    if (feature.geometry.type === 'Point' && isPointType(p.type)) {
      const [longitude, latitude] = feature.geometry.coordinates as [number, number];
      const stage = Number(p.stage);
      points.push({
        id,
        type: p.type,
        name: localized(p, 'name', language),
        description: localized(p, 'description', language),
        tip: localized(p, 'tip', language),
        stage: isStageNumber(stage) ? stage : 1,
        latitude,
        longitude,
      });
    } else if (feature.geometry.type === 'LineString') {
      const coordinates = feature.geometry.coordinates as [number, number][];
      routes.push({
        id,
        name: localized(p, 'name', language),
        distanceM: Number(p.distanceM ?? 0),
        durationS: Number(p.durationS ?? 0),
        pointIds: Array.isArray(p.pointIds) ? p.pointIds.map(String) : [],
        path: coordinates.map(([longitude, latitude]) => ({ latitude, longitude })),
      });
    }
  });
  return { points, routes };
}

function parse(file: CenterFile, language: Language): ExamCenter {
  return {
    id: file.examCenter.id,
    name: localized(file.examCenter, 'name', language),
    district: file.examCenter.district,
    latitude: file.examCenter.lat,
    longitude: file.examCenter.lng,
    placeholder: Boolean(file.examCenter.placeholder),
    type: 'demo',
    address: null,
    approximate: false,
    ...parseFeatures(file.features, language),
  };
}

interface OfficialCenter {
  id: string; name: string; name_en: string | null; type: 'imt' | 'private'; address: string; postal_code: string;
  locality: string; lat: number; lng: number; coords: 'official' | 'approximate';
}

/**
 * The official IMT lists (data/exam-centers/centers.json). Critical points and practice routes
 * come only from curated files validated by instructors, so these start without them.
 */
const official = (language: Language): ExamCenter[] =>
  (officialCenters.centres as OfficialCenter[])
    .map((c) => ({
      id: c.id,
      name: (language === 'en' ? c.name_en : null) ?? c.name,
      district: c.locality,
      latitude: c.lat,
      longitude: c.lng,
      placeholder: false,
      type: c.type,
      address: `${c.address}, ${c.postal_code} ${c.locality}`,
      approximate: c.coords === 'approximate',
      points: [],
      routes: [],
    }))
    .sort((a, b) => a.district.localeCompare(b.district, 'pt') || a.name.localeCompare(b.name, 'pt'));

/** The sample centre with demo points and routes exists only in development builds (and tests). */
const FILES: CenterFile[] = __DEV__ ? [portoExample as CenterFile] : [];

const cache = new Map<Language, ExamCenter[]>();

/** Parsed once per language; read during render so a language change shows the new copy. */
const centers = (): ExamCenter[] => {
  const language = currentLanguage();
  let list = cache.get(language);
  if (!list) {
    list = [...FILES.map((file) => parse(file, language)), ...official(language)];
    cache.set(language, list);
  }
  return list;
};

const fromJson = (json: string, language: Language): CenterContent | null => {
  try {
    const parsed = JSON.parse(json) as { features?: Feature[] };
    return parseFeatures(parsed.features ?? [], language);
  } catch {
    return null;
  }
};

export const examCenterRepository = {
  list: (): ExamCenter[] => centers(),
  byId: (id: string | null): ExamCenter | null => centers().find((center) => center.id === id) ?? null,

  /**
   * Validated critical points and routes for an official centre, from Supabase (so they can
   * change without an app release). The last copy is cached in SQLite and used offline.
   */
  content: async (id: string, language: Language = currentLanguage()): Promise<CenterContent> => {
    const base = examCenterRepository.byId(id);
    if (!base || base.type === 'demo') return { points: base?.points ?? [], routes: base?.routes ?? [] };
    const database = db();
    if (supabase) {
      try {
        const { data, error } = await supabase.rpc('exam_center_content', { p_slug: id });
        if (error) throw error;
        const json = JSON.stringify(data ?? { features: [] });
        await database.runAsync(
          'INSERT OR REPLACE INTO exam_center_content (center_id, json, fetched_at) VALUES (?, ?, ?)',
          id,
          json,
          new Date().toISOString(),
        );
        return fromJson(json, language) ?? { points: [], routes: [] };
      } catch {
        // Offline, signed out, or the function is not deployed yet: use the cached copy.
      }
    }
    const row = await database.getFirstAsync<{ json: string }>('SELECT json FROM exam_center_content WHERE center_id = ?', id);
    return (row ? fromJson(row.json, language) : null) ?? { points: [], routes: [] };
  },
};
