import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { Layout, Radius } from '@/constants/theme';
import { readableTextOn } from '@/lib/contrast';

export interface CategoryTileProps {
  readonly color: string;
  readonly symbol: IconName;
  readonly size?: number;
}

/**
 * The coloured rounded square that leads a category's row, as in Settings.
 * The glyph is black or white by contrast, the same rule as chip labels:
 * white fails on most of the palette.
 */
export function CategoryTile({ color, symbol, size = Layout.tileSize }: CategoryTileProps) {
  return (
    <View
      style={[
        styles.tile,
        { width: size, height: size, borderRadius: (Radius.tile * size) / Layout.tileSize, backgroundColor: color },
      ]}
    >
      <Icon name={symbol} color={readableTextOn(color)} size={size * 0.56} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
