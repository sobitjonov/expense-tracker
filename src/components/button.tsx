import { ActivityIndicator, Pressable, StyleSheet, type PressableProps } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Layout, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ButtonVariant = 'primary' | 'secondary' | 'destructive';

export type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  readonly label: string;
  readonly variant?: ButtonVariant;
  readonly icon?: IconName;
  /** Shows a spinner in place of the label and blocks presses. */
  readonly busy?: boolean;
};

/**
 * A full-width button. One primary per screen: the action the screen exists
 * for. Secondary and destructive sit on a surface, like grouped-list actions.
 */
export function Button({
  label,
  variant = 'primary',
  icon,
  busy = false,
  disabled,
  accessibilityLabel,
  ...rest
}: ButtonProps) {
  const theme = useTheme();
  const isDisabled = disabled === true || busy;

  const background = variant === 'primary' ? theme.accent : theme.surface;
  const foreground =
    variant === 'primary' ? theme.onAccent : variant === 'destructive' ? theme.danger : theme.tint;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy }}
      disabled={isDisabled}
      {...rest}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: background },
        isDisabled && !busy && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={foreground} />
      ) : (
        <>
          {icon !== undefined ? <Icon name={icon} color={foreground} size={18} weight="bold" /> : null}
          <ThemedText type="headline" style={{ color: foreground }}>
            {label}
          </ThemedText>
        </>
      )}
    </Pressable>
  );
}

export type TextButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  readonly label: string;
  /** The confirming action of a sheet ("Done") is bold, the dismissing one is not. */
  readonly emphasized?: boolean;
};

/** A tinted word, for navigation-bar actions and inline links. */
export function TextButton({ label, emphasized = false, disabled, ...rest }: TextButtonProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      hitSlop={Spacing.sm}
      {...rest}
      style={({ pressed }) => [styles.textButton, pressed && styles.pressed]}
    >
      <ThemedText
        type={emphasized ? 'headline' : 'body'}
        style={{ color: disabled === true ? theme.disabled : theme.tint }}
      >
        {label}
      </ThemedText>
    </Pressable>
  );
}

export type IconButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  readonly icon: IconName;
  /** Required: an icon alone says nothing to VoiceOver. */
  readonly accessibilityLabel: string;
  readonly size?: number;
};

export function IconButton({ icon, size = 22, disabled, ...rest }: IconButtonProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      {...rest}
      style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
    >
      <Icon name={icon} color={disabled === true ? theme.disabled : theme.tint} size={size} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 50,
    borderRadius: Radius.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  textButton: {
    minHeight: Layout.minTouch,
    justifyContent: 'center',
  },
  iconButton: {
    width: Layout.minTouch,
    height: Layout.minTouch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.6,
  },
});
