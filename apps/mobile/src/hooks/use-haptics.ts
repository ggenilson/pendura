import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const enabled = Platform.OS !== 'web';

/** One vocabulary for touch feedback across the app (§6.5). */
export const haptics = {
  /** A choice or a toggle. */
  select: () => {
    if (enabled) void Haptics.selectionAsync();
  },
  /** Pressing a button. */
  tap: () => {
    if (enabled) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  },
  /** A heavier press: start/end a session, the big Drive Mode buttons. */
  thump: () => {
    if (enabled) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  },
  /** Stage completed, session saved. */
  success: () => {
    if (enabled) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  },
  /** A minor mistake logged. */
  warning: () => {
    if (enabled) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  },
  /** A serious mistake logged, or something failed. */
  error: () => {
    if (enabled) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  },
};
