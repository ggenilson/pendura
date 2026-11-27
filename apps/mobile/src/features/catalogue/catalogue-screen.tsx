import { Flag, MapPin, Play, Route, Sparkles, TriangleAlert } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import {
  Button,
  Card,
  Chip,
  EmptyState,
  Gauge,
  ListDivider,
  ListRow,
  OptionCard,
  ProgressBar,
  ProgressRing,
  Screen,
  Section,
  Skeleton,
  Stat,
  Text,
  TextField,
} from '@/components/kit';
import { Colors, Radius, Space, type ThemeColor } from '@/constants/theme';
import { useScheme, useTheme } from '@/hooks/use-theme';

const SWATCHES: ThemeColor[] = ['bg', 'surface', 'surfaceRaised', 'border', 'text', 'textMuted', 'accent', 'success', 'danger', 'warning', 'info'];

/** The internal component catalogue (§14 phase 0): every base component in the current theme. */
export default function CatalogueScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const scheme = useScheme();
  const [selected, setSelected] = useState(true);
  const [chip, setChip] = useState(1);
  return (
    <Screen topInset={false} testID="catalogue">
      <Text color="textMuted">{t('catalogue.subtitle')}</Text>

      <Block title={t('catalogue.typography')}>
        <Text variant="hero">64</Text>
        <Text variant="title1">Título 34</Text>
        <Text variant="title2">Título 28</Text>
        <Text variant="title3">Título 22</Text>
        <Text variant="body">Corpo 17 — Boa. Hoje treinamos rotundas.</Text>
        <Text variant="callout" color="textMuted">
          Secundário 15 — Avisa antes, não durante.
        </Text>
        <Text variant="caption" color="textFaint">
          Legenda 13
        </Text>
        <Text variant="eyebrow" color="accentText">
          Etiqueta
        </Text>
      </Block>

      <Block title={t('catalogue.colors')}>
        <View style={styles.swatches}>
          {SWATCHES.map((key) => (
            <View key={key} style={styles.swatch}>
              <View style={[styles.swatchColor, { backgroundColor: theme[key], borderColor: theme.border }]} />
              <Text variant="caption" color="textMuted">
                {key}
              </Text>
              <Text variant="caption" color="textFaint">
                {Colors[scheme][key]}
              </Text>
            </View>
          ))}
        </View>
      </Block>

      <Block title={t('catalogue.buttons')}>
        <Button label="Começar sessão" icon={Play} onPress={() => undefined} />
        <Button label="Secundário" variant="secondary" onPress={() => undefined} />
        <Button label="Fantasma" variant="ghost" onPress={() => undefined} />
        <Button label="Apagar" variant="danger" onPress={() => undefined} />
        <Button label="A carregar" loading onPress={() => undefined} />
        <Button label="Modo tutor" size="tutor" icon={Flag} onPress={() => undefined} />
        <View style={styles.row}>
          <Button label="Pequeno" size="small" onPress={() => undefined} />
          <Button label="Pequeno" size="small" variant="secondary" onPress={() => undefined} />
        </View>
      </Block>

      <Block title={t('catalogue.chips')}>
        <View style={styles.wrap}>
          <Chip label="Neutro" />
          <Chip label="Âmbar" tone="accent" icon={Sparkles} />
          <Chip label="Concluída" tone="success" />
          <Chip label="Grave" tone="danger" />
          <Chip label="Leve" tone="warning" icon={TriangleAlert} />
          <Chip label="Subida" tone="info" />
          {[1, 2, 3].map((n) => (
            <Chip key={n} label={`Etapa ${n}`} selected={chip === n} onPress={() => setChip(n)} />
          ))}
        </View>
      </Block>

      <Block title={t('catalogue.cards')}>
        <Card glow>
          <Text variant="eyebrow" color="accentText">
            Cartão principal
          </Text>
          <Text variant="title3">Com brilho âmbar subtil</Text>
        </Card>
        <Card onPress={() => undefined} accessibilityLabel="Cartão tocável">
          <Text variant="bodyStrong">Cartão tocável</Text>
          <Text variant="callout" color="textMuted">
            Encolhe ligeiramente ao toque.
          </Text>
        </Card>
      </Block>

      <Block title={t('catalogue.progress')}>
        <View style={styles.center}>
          <ProgressRing progress={3.4 / 8} segments={8} size={160}>
            <Text variant="hero">3</Text>
          </ProgressRing>
          <Gauge value={62} color={theme.accent} size={180}>
            <Text variant="title2">62</Text>
          </Gauge>
        </View>
        <ProgressBar progress={0.6} />
        <View style={styles.row}>
          <Stat value={12} label="Sessões" />
          <Stat value={84.2} unit="km" label="Quilómetros" format={(n) => n.toFixed(1).replace('.', ',')} />
          <Stat value={9.5} unit="h" label="Horas" format={(n) => n.toFixed(1).replace('.', ',')} />
        </View>
      </Block>

      <Block title={t('catalogue.options')}>
        <OptionCard icon={Route} title="Opção" body="Uma resposta por ecrã." selected={selected} onPress={() => setSelected(!selected)} />
        <TextField placeholder="Campo de texto" />
      </Block>

      <Block title={t('catalogue.rows')}>
        <Card padded={false}>
          <ListRow icon={MapPin} title="Centro de exame" value="Porto" onPress={() => undefined} />
          <ListDivider />
          <ListRow icon={Flag} title="Linha simples" subtitle="Com subtítulo" />
        </Card>
      </Block>

      <Block title={t('catalogue.states')}>
        <Skeleton height={20} width="60%" />
        <Skeleton height={80} radius={Radius.card} />
        <Card>
          <EmptyState icon={Route} title="Sem sessões" body="A primeira aparece aqui." action={{ label: 'Começar', onPress: () => undefined }} />
        </Card>
      </Block>
    </Screen>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Section title={title}>
      <View style={styles.block}>{children}</View>
    </Section>
  );
}

const styles = StyleSheet.create({
  block: { gap: Space.md },
  row: { flexDirection: 'row', gap: Space.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
  center: { alignItems: 'center', gap: Space.lg },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.md },
  swatch: { width: 96, gap: 2 },
  swatchColor: { height: 48, borderRadius: 12, borderWidth: 1, marginBottom: Space.xs },
});
