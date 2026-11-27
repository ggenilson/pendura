import { router } from 'expo-router';
import { ClipboardCheck, Eye, Play, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Icon, Text } from '@/components/kit';
import { Font, Gutter, Space } from '@/constants/theme';
import { stageById } from '@/content/stages';
import { useLearner } from '@/hooks/use-data';
import { useTheme } from '@/hooks/use-theme';
import { firstNameOf } from '@/lib/format';

/**
 * Tutor Mode (§2, §6.7): large text, maximum contrast, plain language, at most two decisions.
 * For the parent or grandparent in the passenger seat, with the car stopped.
 */
export default function TutorScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { data: learner } = useLearner();
  const stage = stageById(learner?.currentStage ?? 1);

  return (
    <View style={[styles.screen, { backgroundColor: theme.bg, paddingTop: insets.top + Space.md, paddingBottom: insets.bottom + Space.lg }]} testID="tutor">
      <Button size="medium" variant="secondary" icon={X} label={t('tutor.exit')} onPress={() => router.back()} style={styles.exit} />
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
          {t('tutor.todayFor', { name: firstNameOf(learner?.name ?? '') })}
        </Text>
        {stage ? (
          <>
            <Text style={[styles.stage, { color: theme.accentText }]}>
              {t('stage.eyebrow', { n: stage.id })} · {stage.title}
            </Text>
            <Text style={[styles.big, { color: theme.text }]}>{stage.goal}</Text>
            <Text style={[styles.section, { color: theme.textMuted }]}>{t('tutor.watch')}</Text>
            {stage.watch.map((line) => (
              <View key={line} style={styles.row}>
                <Icon icon={Eye} size={24} color="accentText" />
                <Text style={[styles.big, styles.flex, { color: theme.text }]}>{line}</Text>
              </View>
            ))}
            <Text style={[styles.tip, { color: theme.textMuted }]}>{stage.tutorTips[0]}</Text>
          </>
        ) : null}
      </ScrollView>
      <View style={styles.actions}>
        <Button
          size="tutor"
          icon={Play}
          label={t('tutor.startSession')}
          onPress={() => {
            router.back();
            router.push({ pathname: '/session/prepare', params: { stage: String(stage?.id ?? 1) } });
          }}
        />
        <Button
          size="tutor"
          variant="secondary"
          icon={ClipboardCheck}
          label={t('tutor.startMock')}
          onPress={() => {
            router.back();
            router.push({ pathname: '/session/prepare', params: { kind: 'mock' } });
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: Gutter },
  flex: { flex: 1 },
  exit: { alignSelf: 'flex-start' },
  body: { paddingVertical: Space.xxl, gap: Space.lg },
  title: { fontFamily: Font.display, fontSize: 34, lineHeight: 40, letterSpacing: -1 },
  stage: { fontFamily: Font.semiBold, fontSize: 19, lineHeight: 26 },
  big: { fontFamily: Font.regular, fontSize: 21, lineHeight: 30 },
  section: { fontFamily: Font.semiBold, fontSize: 17, lineHeight: 22, letterSpacing: 1, textTransform: 'uppercase', marginTop: Space.lg },
  row: { flexDirection: 'row', gap: Space.md, alignItems: 'flex-start' },
  tip: { fontFamily: Font.medium, fontSize: 19, lineHeight: 28, marginTop: Space.lg },
  actions: { gap: Space.md },
});
