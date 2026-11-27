import type { ErrorCategory, MockOutcome, StageNumber } from '@pendura/shared';
import { CircleAlert, CircleCheck, CircleX, type LucideIcon } from 'lucide-react-native';

import type { ThemeColor } from '@/constants/theme';

export const OUTCOME_STYLE: Record<MockOutcome, { color: ThemeColor; soft: ThemeColor; icon: LucideIcon }> = {
  likely_pass: { color: 'success', soft: 'successSoft', icon: CircleCheck },
  at_risk: { color: 'warning', soft: 'warningSoft', icon: CircleAlert },
  likely_fail: { color: 'danger', soft: 'dangerSoft', icon: CircleX },
};

/** Where each mistake category is practised in the plan. TODO(instructor): confirm the mapping. */
export const CATEGORY_STAGE: Record<ErrorCategory, StageNumber> = {
  mirrors: 7,
  signalling: 5,
  priority: 4,
  speed: 3,
  lanePosition: 3,
  manoeuvres: 6,
  signsLights: 7,
  pedestrians: 4,
};
