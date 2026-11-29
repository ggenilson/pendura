import { Camera, GeoJSONSource, Layer, Map, ViewAnnotation, type CameraRef } from '@maplibre/maplibre-react-native';
import { BlurView } from 'expo-blur';
import { router } from 'expo-router';
import { GraduationCap, MapPin, Play, Route as RouteIcon } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Chip, EmptyState, Icon, PressableScale, Screen, Text, TAB_BAR_CLEARANCE } from '@/components/kit';
import { Gutter, Radius, Space } from '@/constants/theme';
import { darkMapStyle } from '@/features/map/map-style';
import { POINT_STYLE } from '@/features/map/point-types';
import { useExamCenter, useLearner } from '@/hooks/use-data';
import { currentLocale } from '@/i18n';
import { haptics } from '@/hooks/use-haptics';
import { useScheme, useTheme } from '@/hooks/use-theme';
import type { ExamCenter, TrainingRoute } from '@/models/exam-center';

/** Exam-area map (§4.4): critical points and practice routes around the chosen exam centre. */
export default function MapScreen() {
  const { t } = useTranslation();
  const { data: learner } = useLearner();
  const center = useExamCenter(learner?.examCenterId);
  if (!center) {
    return (
      <Screen tabBar>
        <Text variant="title1" accessibilityRole="header">
          {t('map.title')}
        </Text>
        <EmptyState
          icon={MapPin}
          title={t('map.noCenter')}
          body={t('map.noCenterBody')}
          action={{ label: t('map.chooseCenter'), onPress: () => router.push('/profile/exam-center') }}
        />
      </Screen>
    );
  }
  return <CenterMap center={center} />;
}

const boundsOf = (route: TrainingRoute): [number, number, number, number] => {
  const lngs = route.path.map((p) => p.longitude);
  const lats = route.path.map((p) => p.latitude);
  return [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)];
};

function CenterMap({ center }: { center: ExamCenter }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const scheme = useScheme();
  const insets = useSafeAreaInsets();
  const camera = useRef<CameraRef>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const style = useMemo(() => darkMapStyle(), []);

  const routes = useMemo<GeoJSON.FeatureCollection>(
    () => ({
      type: 'FeatureCollection',
      features: center.routes.map((route) => ({
        type: 'Feature',
        id: route.id,
        properties: { id: route.id, selected: route.id === selected },
        geometry: { type: 'LineString', coordinates: route.path.map((p) => [p.longitude, p.latitude]) },
      })),
    }),
    [center.routes, selected],
  );

  const select = (route: TrainingRoute) => {
    haptics.select();
    const next = selected === route.id ? null : route.id;
    setSelected(next);
    if (next) {
      camera.current?.fitBounds(boundsOf(route), {
        padding: { top: insets.top + 120, bottom: TAB_BAR_CLEARANCE + 230, left: 48, right: 48 },
        duration: 900,
      });
    } else {
      camera.current?.flyTo({ center: [center.longitude, center.latitude], zoom: 13.4, duration: 900 });
    }
  };

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]} testID="map">
      <Map
        style={styles.flex}
        mapStyle={style}
        logo={false}
        compass={false}
        attribution
        attributionPosition={{ top: insets.top + 96, right: 12 }}
        tintColor={theme.accent}>
        <Camera ref={camera} initialViewState={{ center: [center.longitude, center.latitude], zoom: 13.4 }} />
        <GeoJSONSource id="routes" data={routes}>
          <Layer
            id="route-casing"
            type="line"
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ 'line-color': '#05080B', 'line-width': ['case', ['get', 'selected'], 10, 7], 'line-opacity': 0.9 }}
          />
          <Layer
            id="route-line"
            type="line"
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{
              'line-color': '#F5B93D',
              'line-width': ['case', ['get', 'selected'], 5, 3],
              'line-opacity': selected ? ['case', ['get', 'selected'], 1, 0.25] : 0.75,
              'line-dasharray': [2, 1.5],
            }}
          />
        </GeoJSONSource>
        <ViewAnnotation id="exam-center" lngLat={[center.longitude, center.latitude]}>
          <View testID="exam-center-marker" style={[styles.centerMarker, { backgroundColor: theme.accent, borderColor: theme.bg }]}>
            <Icon icon={GraduationCap} size={18} tint={theme.onAccent} />
          </View>
        </ViewAnnotation>
        {center.points.map((point) => {
          const s = POINT_STYLE[point.type];
          return (
            <ViewAnnotation key={point.id} id={point.id} lngLat={[point.longitude, point.latitude]}>
              <PressableScale
                testID={`point-${point.id}`}
                onPress={() => {
                  haptics.tap();
                  router.push({ pathname: '/map/point/[id]', params: { id: point.id } });
                }}
                accessibilityRole="button"
                accessibilityLabel={`${t(`map.types.${point.type}`)}: ${point.name}`}
                style={[styles.marker, { backgroundColor: theme[s.color], borderColor: theme.bg }]}>
                <Icon icon={s.icon} size={18} color="onAccent" strokeWidth={2.4} />
              </PressableScale>
            </ViewAnnotation>
          );
        })}
      </Map>

      <View style={[styles.top, { top: insets.top + Space.sm }]} pointerEvents="box-none">
        <View style={[styles.glass, { borderColor: theme.border }]}>
          <BlurView intensity={40} tint={scheme === 'dark' ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: scheme === 'dark' ? 'rgba(20,26,33,0.72)' : 'rgba(255,255,255,0.8)' }]} />
          <Text variant="eyebrow" color="textMuted">
            {t('map.title')}
          </Text>
          <Text variant="title3" numberOfLines={2}>
            {center.name}
          </Text>
          <View style={styles.topChips}>
            {center.points.length > 0 ? <Chip icon={MapPin} label={`${center.points.length} ${t('map.points').toLowerCase()}`} /> : null}
            {center.type !== 'demo' ? <Chip label={t(`examCenter.type.${center.type}`)} /> : null}
            {center.placeholder ? <Chip tone="warning" label={t('common.placeholderData')} /> : null}
            {center.approximate ? <Chip tone="warning" label={t('examCenter.approximate')} /> : null}
          </View>
          {center.address ? (
            <Text variant="caption" color="textMuted" numberOfLines={2}>
              {center.address}
            </Text>
          ) : null}
          {center.points.length === 0 ? (
            <Text variant="caption" color="textMuted" testID="exam-center-no-points">
              {t('examCenter.noPoints')}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={[styles.bottom, { bottom: TAB_BAR_CLEARANCE + insets.bottom - Space.lg }]} pointerEvents="box-none">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.routes}>
          {center.routes.map((route) => {
            const active = route.id === selected;
            return (
              <PressableScale
                key={route.id}
                testID={`route-${route.id}`}
                onPress={() => select(route)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={route.name}
                style={[
                  styles.routeCard,
                  { backgroundColor: theme.surfaceRaised, borderColor: active ? theme.accent : theme.border },
                ]}>
                <View style={styles.routeHead}>
                  <Icon icon={RouteIcon} size={16} color={active ? 'accentText' : 'textMuted'} />
                  <Text variant="calloutStrong" numberOfLines={1} style={styles.flex}>
                    {route.name}
                  </Text>
                </View>
                <Text variant="caption" color="textMuted">
                  {t('map.routeMeta', {
                    km: (route.distanceM / 1000).toLocaleString(currentLocale(), { maximumFractionDigits: 1 }),
                    min: Math.round(route.durationS / 60),
                    points: route.pointIds.length,
                  })}
                </Text>
              </PressableScale>
            );
          })}
        </ScrollView>
        {selected ? (
          <View style={styles.practise}>
            <Button
              testID="route-practise"
              icon={Play}
              label={t('map.practiseRoute')}
              onPress={() => router.push({ pathname: '/session/prepare', params: { route: selected } })}
            />
          </View>
        ) : null}
        <Text variant="caption" color="textMuted" style={styles.attribution}>
          {t('map.attribution')} · {t('map.noMotorways')}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centerMarker: { width: 36, height: 36, borderRadius: 18, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  top: { position: 'absolute', left: Gutter, right: Gutter },
  glass: { borderRadius: Radius.card, borderWidth: 1, padding: Space.lg, overflow: 'hidden', gap: Space.xxs },
  topChips: { flexDirection: 'row', gap: Space.sm, marginTop: Space.sm, flexWrap: 'wrap' },
  marker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  bottom: { position: 'absolute', left: 0, right: 0, gap: Space.sm },
  routes: { paddingHorizontal: Gutter, gap: Space.md },
  routeCard: { width: 230, borderRadius: Radius.card, borderWidth: 1.5, padding: Space.lg, gap: Space.xs },
  routeHead: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  attribution: { paddingHorizontal: Gutter },
  practise: { paddingHorizontal: Gutter },
});
