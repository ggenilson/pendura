import type { CriticalPointType } from '@pendura/shared';
import { CircleDot, EyeOff, Footprints, Merge, Mountain, RotateCcw, School, Shrink, type LucideIcon } from 'lucide-react-native';

import type { ThemeColor } from '@/constants/theme';

/** Each critical point type: a colour and a Lucide icon, so colour is never the only cue (§6.9). */
export const POINT_STYLE: Record<CriticalPointType, { color: ThemeColor; icon: LucideIcon }> = {
  multi_lane_roundabout: { color: 'accent', icon: RotateCcw },
  mini_roundabout: { color: 'accent', icon: CircleDot },
  uncontrolled_junction: { color: 'warning', icon: Merge },
  uphill_stop: { color: 'info', icon: Mountain },
  dangerous_crossing: { color: 'danger', icon: Footprints },
  hidden_sign: { color: 'warning', icon: EyeOff },
  road_narrowing: { color: 'warning', icon: Shrink },
  school_zone: { color: 'danger', icon: School },
};
