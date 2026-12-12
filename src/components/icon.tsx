import { SymbolView, type SFSymbol, type SymbolWeight } from 'expo-symbols';

export type IconName = SFSymbol;

export interface IconProps {
  readonly name: IconName;
  readonly color: string;
  readonly size?: number;
  readonly weight?: SymbolWeight;
}

/**
 * An SF Symbol. Always decorative: the control it sits in carries the label,
 * so VoiceOver never reads a symbol's internal name.
 */
export function Icon({ name, color, size = 20, weight = 'semibold' }: IconProps) {
  return (
    <SymbolView
      name={name}
      size={size}
      tintColor={color}
      weight={weight}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
