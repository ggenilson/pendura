import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { queryKeys } from '@/constants/query-keys';
import { currentLanguage } from '@/i18n';
import type { ExamCenter } from '@/models/exam-center';
import { dashboardRepository } from '@/repositories/dashboard-repository';
import { examCenterRepository } from '@/repositories/exam-center-repository';
import { learnerRepository } from '@/repositories/learner-repository';
import { mockExamRepository, sessionRepository } from '@/repositories/session-repository';

/** The learner on this device, or null before onboarding. */
export const useLearner = () => useQuery({ queryKey: queryKeys.learner, queryFn: learnerRepository.get });

/** Everything Home, Plan and Exam show, computed locally. */
export const useDashboard = () => useQuery({ queryKey: queryKeys.dashboard, queryFn: dashboardRepository.load });

export const useSessionDetail = (id: string) =>
  useQuery({ queryKey: queryKeys.session(id), queryFn: () => sessionRepository.detail(id) });

export const useMockExam = (id: string) =>
  useQuery({ queryKey: queryKeys.mockExam(id), queryFn: () => mockExamRepository.detail(id) });

/**
 * An exam centre with its validated critical points and practice routes. The centre itself is
 * bundled; points and routes come from Supabase (cached offline). Null for an unknown id.
 */
export function useExamCenter(id: string | null | undefined): ExamCenter | null {
  useTranslation(); // re-render (and re-key) on a language change
  const language = currentLanguage();
  const base = examCenterRepository.byId(id ?? null);
  const remote = Boolean(base) && base?.type !== 'demo';
  const { data } = useQuery({
    queryKey: queryKeys.examCenterContent(id ?? '', language),
    queryFn: () => examCenterRepository.content(id!, language),
    enabled: remote,
    staleTime: 10 * 60_000,
  });
  return useMemo(() => (base && remote && data ? { ...base, ...data } : base), [base, remote, data]);
}

/** After any write: local queries are cheap, so refresh them all. */
export function useRefreshAll() {
  const client = useQueryClient();
  return useCallback(() => client.invalidateQueries(), [client]);
}
