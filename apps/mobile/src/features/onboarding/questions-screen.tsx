import { localToday, minExamDate } from '@pendura/shared';
import { router } from 'expo-router';
import {
  ArrowLeft,
  ArrowRight,
  Car,
  CircleHelp,
  Cog,
  Footprints,
  Gauge as GaugeIcon,
  MapPin,
  Sparkles,
  UserRoundCheck,
  UserRoundSearch,
} from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView, KeyboardStickyView } from 'react-native-keyboard-controller';
import Animated, { FadeIn, FadeInRight, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, Icon, IconButton, OptionCard, ProgressBar, Text, TextField } from '@/components/kit';
import { Gutter, Space } from '@/constants/theme';
import { DateField } from '@/features/onboarding/date-field';
import { useOnboardingStore } from '@/features/onboarding/onboarding-store';
import { haptics } from '@/hooks/use-haptics';
import { useTheme } from '@/hooks/use-theme';
import { formatDate } from '@/lib/format';
import { examCenterRepository } from '@/repositories/exam-center-repository';

const STEPS = ['name', 'tutor', 'imt', 'school', 'center', 'gearbox', 'confidence'] as const;
type Step = (typeof STEPS)[number];

/** The tutor regime started on 5 July 2026 (DL 112/2026): no notification can be older. */
const REGIME_START = new Date('2026-07-05T12:00:00');

/** One question per screen, with a progress bar (§4.1). Target: done in under 90 s. */
export default function QuestionsScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const store = useOnboardingStore();
  const step: Step = STEPS[index];

  const valid: Record<Step, boolean> = {
    name: store.name.trim().length > 0 && store.adult,
    tutor: store.hasTutor !== null,
    imt: store.imtUnknown || store.imtNotifiedAt !== null,
    school: true,
    center: true,
    gearbox: store.gearbox !== null,
    confidence: store.confidence !== null,
  };

  const next = () => {
    if (index < STEPS.length - 1) setIndex(index + 1);
    else router.push('/safety');
  };
  const back = () => (index === 0 ? router.back() : setIndex(index - 1));

  return (
    <View style={[styles.screen, { backgroundColor: theme.bg, paddingTop: insets.top + Space.sm }]}>
      <View style={styles.header}>
        <IconButton icon={ArrowLeft} label={t('common.back')} onPress={back} testID="onboarding-back" />
        <View style={styles.progress}>
          <ProgressBar progress={(index + 1) / STEPS.length} />
        </View>
        <Text variant="captionStrong" color="textMuted" style={styles.counter}>
          {t('onboarding.step', { current: index + 1, total: STEPS.length })}
        </Text>
      </View>

      <KeyboardAwareScrollView
        style={styles.flex}
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
        bottomOffset={120}>
        <Animated.View key={step} entering={FadeInRight.springify().damping(20).stiffness(200)} exiting={FadeOut.duration(120)} style={styles.stepBody}>
          {step === 'name' ? <NameStep /> : null}
          {step === 'tutor' ? <TutorStep /> : null}
          {step === 'imt' ? <ImtStep /> : null}
          {step === 'school' ? <SchoolStep onSubmit={next} /> : null}
          {step === 'center' ? <CenterStep /> : null}
          {step === 'gearbox' ? <GearboxStep /> : null}
          {step === 'confidence' ? <ConfidenceStep /> : null}
        </Animated.View>
      </KeyboardAwareScrollView>

      <KeyboardStickyView offset={{ opened: insets.bottom - Space.sm }}>
        <View style={[styles.footer, { paddingBottom: insets.bottom + Space.md, backgroundColor: theme.bg }]}>
          <Button
            testID="onboarding-continue"
            label={t('common.continue')}
            trailingIcon={ArrowRight}
            disabled={!valid[step]}
            onPress={next}
          />
        </View>
      </KeyboardStickyView>
    </View>
  );
}

function Title({ title, body }: { title: string; body?: string }) {
  return (
    <View style={styles.titleBlock}>
      <Text variant="title2" accessibilityRole="header">
        {title}
      </Text>
      {body ? <Text color="textMuted">{body}</Text> : null}
    </View>
  );
}

function Checkbox({ label, checked, onToggle, testID }: { label: string; checked: boolean; onToggle: () => void; testID?: string }) {
  return (
    <OptionCard
      testID={testID}
      title={label}
      selected={checked}
      onPress={() => {
        haptics.select();
        onToggle();
      }}
    />
  );
}

function NameStep() {
  const { t } = useTranslation();
  const { name, adult, set } = useOnboardingStore();
  return (
    <>
      <Title title={t('onboarding.name.title')} body={t('onboarding.name.body')} />
      <TextField
        testID="onboarding-name"
        large
        autoFocus
        placeholder={t('onboarding.name.placeholder')}
        value={name}
        onChangeText={(value) => set({ name: value })}
        autoCapitalize="words"
        autoComplete="name"
        textContentType="givenName"
        returnKeyType="done"
      />
      <Checkbox testID="onboarding-adult" label={t('onboarding.name.adult')} checked={adult} onToggle={() => set({ adult: !adult })} />
    </>
  );
}

function TutorStep() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { hasTutor, tutorName, set } = useOnboardingStore();
  const requirements = t('onboarding.tutor.requirements', { returnObjects: true }) as string[];
  return (
    <>
      <Title title={t('onboarding.tutor.title')} body={t('onboarding.tutor.body')} />
      <OptionCard
        testID="tutor-yes"
        icon={UserRoundCheck}
        title={t('onboarding.tutor.yes')}
        body={t('onboarding.tutor.yesBody')}
        selected={hasTutor === true}
        onPress={() => set({ hasTutor: true })}
      />
      <OptionCard
        testID="tutor-no"
        icon={UserRoundSearch}
        title={t('onboarding.tutor.no')}
        body={t('onboarding.tutor.noBody')}
        selected={hasTutor === false}
        onPress={() => set({ hasTutor: false })}
      />
      {hasTutor === true ? (
        <Animated.View entering={FadeIn.duration(200)}>
          <TextField
            placeholder={t('onboarding.tutor.namePlaceholder')}
            value={tutorName}
            onChangeText={(value) => set({ tutorName: value })}
            autoCapitalize="words"
          />
        </Animated.View>
      ) : null}
      {hasTutor === false ? (
        <Animated.View entering={FadeIn.duration(200)}>
          <Card>
            <Text variant="bodyStrong">{t('onboarding.tutor.requirementsTitle')}</Text>
            <View style={styles.list}>
              {requirements.map((line) => (
                <View key={line} style={styles.listRow}>
                  <View style={[styles.bullet, { backgroundColor: theme.accent }]} />
                  <Text variant="callout" color="textMuted" style={styles.flex}>
                    {line}
                  </Text>
                </View>
              ))}
            </View>
            <Text variant="caption" color="textFaint" style={styles.note}>
              {t('onboarding.tutor.schoolNotice')}
            </Text>
          </Card>
        </Animated.View>
      ) : null}
    </>
  );
}

function ImtStep() {
  const { t } = useTranslation();
  const { imtNotifiedAt, imtUnknown, set } = useOnboardingStore();
  const examDate = imtNotifiedAt ? minExamDate(imtNotifiedAt) : null;
  const canNow = examDate !== null && examDate <= localToday();
  return (
    <>
      <Title title={t('onboarding.imt.title')} body={t('onboarding.imt.body')} />
      <DateField
        value={imtNotifiedAt}
        minimumDate={REGIME_START}
        maximumDate={new Date()}
        onChange={(date) => set({ imtNotifiedAt: date, imtUnknown: false })}
      />
      {examDate && !imtUnknown ? (
        <Animated.View entering={FadeIn.duration(250)}>
          <Card glow>
            <View style={styles.resultRow}>
              <Icon icon={Sparkles} color="accentText" />
              <Text variant="bodyStrong" style={styles.flex}>
                {canNow ? t('onboarding.imt.resultNow') : t('onboarding.imt.result', { date: formatDate(examDate) })}
              </Text>
            </View>
          </Card>
        </Animated.View>
      ) : null}
      <OptionCard
        testID="imt-unknown"
        icon={CircleHelp}
        title={t('common.notSure')}
        selected={imtUnknown}
        onPress={() => set({ imtUnknown: !imtUnknown, imtNotifiedAt: null })}
      />
    </>
  );
}

function SchoolStep({ onSubmit }: { onSubmit: () => void }) {
  const { t } = useTranslation();
  const { schoolName, set } = useOnboardingStore();
  return (
    <>
      <Title title={t('onboarding.school.title')} body={t('onboarding.school.body')} />
      <TextField
        testID="onboarding-school"
        large
        autoFocus={Platform.OS === 'ios'}
        placeholder={t('onboarding.school.placeholder')}
        value={schoolName}
        onChangeText={(value) => set({ schoolName: value })}
        autoCapitalize="words"
        returnKeyType="next"
        onSubmitEditing={onSubmit}
      />
    </>
  );
}

function CenterStep() {
  const { t } = useTranslation();
  const { examCenterId, set } = useOnboardingStore();
  const centers = examCenterRepository.list();
  return (
    <>
      <Title title={t('onboarding.center.title')} body={t('onboarding.center.body')} />
      {centers.map((center) => (
        <OptionCard
          key={center.id}
          testID={`center-${center.id}`}
          icon={MapPin}
          title={center.name}
          body={center.placeholder ? `${center.district} · ${t('common.placeholderData')}` : center.district}
          selected={examCenterId === center.id}
          onPress={() => set({ examCenterId: center.id })}
        />
      ))}
      <OptionCard
        icon={CircleHelp}
        title={t('common.notSure')}
        selected={examCenterId === null}
        onPress={() => set({ examCenterId: null })}
      />
    </>
  );
}

function GearboxStep() {
  const { t } = useTranslation();
  const { gearbox, set } = useOnboardingStore();
  return (
    <>
      <Title title={t('onboarding.gearbox.title')} />
      <OptionCard
        testID="gearbox-manual"
        icon={Cog}
        title={t('onboarding.gearbox.manual')}
        body={t('onboarding.gearbox.manualBody')}
        selected={gearbox === 'manual'}
        onPress={() => set({ gearbox: 'manual' })}
      />
      <OptionCard
        testID="gearbox-automatic"
        icon={Car}
        title={t('onboarding.gearbox.automatic')}
        body={t('onboarding.gearbox.automaticBody')}
        selected={gearbox === 'automatic'}
        onPress={() => set({ gearbox: 'automatic' })}
      />
    </>
  );
}

function ConfidenceStep() {
  const { t } = useTranslation();
  const { confidence, set } = useOnboardingStore();
  return (
    <>
      <Title title={t('onboarding.confidence.title')} body={t('onboarding.confidence.body')} />
      <OptionCard
        testID="confidence-never"
        icon={Footprints}
        title={t('onboarding.confidence.never')}
        body={t('onboarding.confidence.neverBody')}
        selected={confidence === 'never'}
        onPress={() => set({ confidence: 'never' })}
      />
      <OptionCard
        testID="confidence-little"
        icon={Car}
        title={t('onboarding.confidence.little')}
        body={t('onboarding.confidence.littleBody')}
        selected={confidence === 'little'}
        onPress={() => set({ confidence: 'little' })}
      />
      <OptionCard
        testID="confidence-confident"
        icon={GaugeIcon}
        title={t('onboarding.confidence.confident')}
        body={t('onboarding.confidence.confidentBody')}
        selected={confidence === 'confident'}
        onPress={() => set({ confidence: 'confident' })}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: Space.md, paddingHorizontal: Gutter, paddingBottom: Space.sm },
  progress: { flex: 1 },
  counter: { minWidth: 76, textAlign: 'right' },
  body: { paddingHorizontal: Gutter, paddingTop: Space.xxl, paddingBottom: Space.huge },
  stepBody: { gap: Space.lg },
  titleBlock: { gap: Space.sm, marginBottom: Space.sm },
  footer: { paddingHorizontal: Gutter, paddingTop: Space.md },
  list: { gap: Space.sm, marginTop: Space.md },
  listRow: { flexDirection: 'row', gap: Space.md, alignItems: 'flex-start' },
  bullet: { width: 6, height: 6, borderRadius: 3, marginTop: 8 },
  note: { marginTop: Space.lg },
  resultRow: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
});
