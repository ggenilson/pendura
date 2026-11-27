import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/constants/query-keys';
import { theoryRepository } from '@/repositories/theory-repository';

export const useTheoryOverview = () => useQuery({ queryKey: queryKeys.theory, queryFn: theoryRepository.overview });
