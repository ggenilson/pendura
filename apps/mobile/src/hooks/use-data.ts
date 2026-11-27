import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { queryKeys } from '@/constants/query-keys';
import { dashboardRepository } from '@/repositories/dashboard-repository';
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

/** After any write: local queries are cheap, so refresh them all. */
export function useRefreshAll() {
  const client = useQueryClient();
  return useCallback(() => client.invalidateQueries(), [client]);
}
