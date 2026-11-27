import { MapPin } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { OptionCard, TextField } from '@/components/kit';
import type { ExamCenter } from '@/models/exam-center';
import { examCenterRepository } from '@/repositories/exam-center-repository';

/** Lowercase without accents, so "evora" finds "Évora". */
const fold = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** The official exam centres, filterable by name or town. Shared by onboarding and the profile. */
export function CenterPicker({ selectedId, onSelect }: { selectedId: string | null; onSelect: (center: ExamCenter) => void }) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const centers = examCenterRepository.list();
  const shown = useMemo(() => {
    const q = fold(query.trim());
    return q ? centers.filter((c) => fold(`${c.name} ${c.district}`).includes(q)) : centers;
  }, [centers, query]);

  return (
    <>
      <TextField
        testID="center-search"
        label={t('examCenter.search')}
        placeholder={t('examCenter.searchPlaceholder')}
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
        returnKeyType="search"
      />
      {shown.map((center) => (
        <OptionCard
          key={center.id}
          testID={`center-${center.id}`}
          icon={MapPin}
          title={center.name}
          body={center.placeholder ? `${center.district} · ${t('common.placeholderData')}` : `${center.district} · ${t(`examCenter.type.${center.type}`)}`}
          selected={selectedId === center.id}
          onPress={() => onSelect(center)}
        />
      ))}
    </>
  );
}
