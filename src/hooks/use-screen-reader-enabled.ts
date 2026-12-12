import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** Whether VoiceOver is running, kept current if it is toggled mid-session. */
export function useScreenReaderEnabled(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let cancelled = false;

    AccessibilityInfo.isScreenReaderEnabled().then(
      (value) => {
        if (!cancelled) {
          setEnabled(value);
        }
      },
      () => undefined
    );

    const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', setEnabled);

    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, []);

  return enabled;
}
