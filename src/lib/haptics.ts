import { notificationAsync, NotificationFeedbackType } from 'expo-haptics';

/**
 * The success tap, played once a save has landed.
 *
 * Fire-and-forget, and a failure is swallowed: the save already succeeded, and
 * a missing Taptic Engine must not turn that into an error on screen. iOS
 * itself skips the tap when System Haptics is off in Settings.
 */
export function confirmSaved(): void {
  notificationAsync(NotificationFeedbackType.Success).catch(() => undefined);
}
