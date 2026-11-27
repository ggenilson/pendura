import type { StyleSpecification } from '@maplibre/maplibre-gl-style-spec';

import { MAP_GLYPHS_URL, MAP_TILES_URL } from '@/lib/config';

/**
 * Pendura's dark MapLibre style on OpenStreetMap vector tiles (OpenMapTiles schema), §6.6:
 * blue-grey roads, very dark blue water, labels in textMuted. Routes are drawn on top in amber.
 */
export function darkMapStyle(): StyleSpecification {
  const label = '#A3ADB6';
  const halo = '#0B0F14';
  return {
    version: 8,
    name: 'pendura-night',
    glyphs: MAP_GLYPHS_URL,
    sources: { omt: { type: 'vector', url: MAP_TILES_URL } },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': '#0D1218' } },
      { id: 'landcover', type: 'fill', source: 'omt', 'source-layer': 'landcover', paint: { 'fill-color': '#0F1619', 'fill-opacity': 0.6 } },
      { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': '#0E1A17', 'fill-opacity': 0.8 } },
      { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': '#08121F' } },
      { id: 'waterway', type: 'line', source: 'omt', 'source-layer': 'waterway', paint: { 'line-color': '#0A1626', 'line-width': 1.2 } },
      {
        id: 'building',
        type: 'fill',
        source: 'omt',
        'source-layer': 'building',
        minzoom: 14,
        paint: { 'fill-color': '#141B23', 'fill-outline-color': '#1A232D' },
      },
      {
        id: 'road-minor',
        type: 'line',
        source: 'omt',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', ['minor', 'service', 'track']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#1C2631', 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.5, 16, 5, 18, 12] },
      },
      {
        id: 'road-mid',
        type: 'line',
        source: 'omt',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', ['secondary', 'tertiary']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#26323F', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.8, 16, 8, 18, 16] },
      },
      {
        id: 'road-major',
        type: 'line',
        source: 'omt',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', ['primary', 'trunk', 'motorway']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#304052', 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1, 16, 10, 18, 20] },
      },
      {
        id: 'road-label',
        type: 'symbol',
        source: 'omt',
        'source-layer': 'transportation_name',
        minzoom: 14,
        layout: {
          'symbol-placement': 'line',
          'text-field': ['coalesce', ['get', 'name:pt'], ['get', 'name']],
          'text-font': ['Noto Sans Regular'],
          'text-size': 11,
        },
        paint: { 'text-color': label, 'text-halo-color': halo, 'text-halo-width': 1.4 },
      },
      {
        id: 'place-label',
        type: 'symbol',
        source: 'omt',
        'source-layer': 'place',
        filter: ['in', ['get', 'class'], ['literal', ['city', 'town', 'village', 'suburb', 'neighbourhood']]],
        layout: {
          'text-field': ['coalesce', ['get', 'name:pt'], ['get', 'name']],
          'text-font': ['Noto Sans Regular'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 10, 11, 14, 14],
        },
        paint: { 'text-color': label, 'text-halo-color': halo, 'text-halo-width': 1.6 },
      },
    ],
  };
}
