import { useColorScheme } from 'react-native';

import { Colors, type ColorScheme } from '@/constants/theme';

export function useScheme(): ColorScheme {
  return useColorScheme() === 'light' ? 'light' : 'dark';
}

export function useTheme() {
  return Colors[useScheme()];
}
