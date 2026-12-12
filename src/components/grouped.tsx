import { Children, Fragment, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Layout, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Inset grouped lists, the layout of Settings, Wallet and Reminders: content
 * sits in rounded cards on a tinted page, under a short heading. Containers
 * are what was missing from the M6 screens, where rows floated on the page.
 */

export interface SectionHeaderProps {
  readonly title: string;
  /** Right-aligned, such as a day's total. */
  readonly trailing?: string;
  /** What VoiceOver reads for the whole heading; defaults to title and trailing. */
  readonly accessibilityLabel?: string;
}

export function SectionHeader({ title, trailing, accessibilityLabel }: SectionHeaderProps) {
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={accessibilityLabel ?? [title, trailing].filter(Boolean).join(', ')}
      style={styles.header}
    >
      <ThemedText type="subheadlineEmphasized" style={styles.headerTitle}>
        {title}
      </ThemedText>
      {trailing !== undefined ? (
        <ThemedText type="subheadline" themeColor="textSecondary" numeric>
          {trailing}
        </ThemedText>
      ) : null}
    </View>
  );
}

export interface GroupedSectionProps {
  readonly title?: string;
  readonly trailing?: string;
  /** Small print under the card, such as why an action is unavailable. */
  readonly footer?: string;
  /** Where separators start; rows that lead with a tile indent further. */
  readonly separatorInset?: number;
  readonly children: ReactNode;
}

/** A heading and a card, with hairlines between the rows inside it. */
export function GroupedSection({
  title,
  trailing,
  footer,
  separatorInset = Layout.separatorInset,
  children,
}: GroupedSectionProps) {
  const theme = useTheme();
  const rows = Children.toArray(children);

  return (
    <View>
      {title !== undefined ? <SectionHeader title={title} trailing={trailing} /> : null}
      <View style={[styles.card, { backgroundColor: theme.surface }]}>
        {rows.map((row, index) => (
          <Fragment key={index}>
            {index > 0 ? <Separator inset={separatorInset} /> : null}
            {row}
          </Fragment>
        ))}
      </View>
      {footer !== undefined ? (
        <ThemedText type="footnote" themeColor="textSecondary" style={styles.footer}>
          {footer}
        </ThemedText>
      ) : null}
    </View>
  );
}

export type CellPosition = 'only' | 'first' | 'middle' | 'last';

export function cellPosition(index: number, count: number): CellPosition {
  if (count === 1) {
    return 'only';
  }
  return index === 0 ? 'first' : index === count - 1 ? 'last' : 'middle';
}

export interface GroupedCellProps {
  readonly position: CellPosition;
  readonly separatorInset?: number;
  readonly children: ReactNode;
}

/**
 * One row's slice of a card, for virtualised lists. A SectionList renders
 * rows one at a time, so it cannot wrap a section in a single card; each cell
 * draws its own part of it instead, rounding only the corners it owns.
 */
export function GroupedCell({
  position,
  separatorInset = Layout.separatorInset,
  children,
}: GroupedCellProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.cell,
        { backgroundColor: theme.surface },
        (position === 'first' || position === 'only') && styles.roundTop,
        (position === 'last' || position === 'only') && styles.roundBottom,
      ]}
    >
      {position === 'middle' || position === 'last' ? <Separator inset={separatorInset} /> : null}
      {children}
    </View>
  );
}

function Separator({ inset }: { readonly inset: number }) {
  const theme = useTheme();

  return <View style={[styles.separator, { marginLeft: inset, backgroundColor: theme.separator }]} />;
}

export type ListRowProps = Omit<PressableProps, 'children' | 'style'> & {
  readonly leading?: ReactNode;
  readonly title: string;
  readonly subtitle?: string | null;
  /** Right-aligned; a string is shown as an amount, with fixed-width digits. */
  readonly trailing?: ReactNode;
  /** Extra content under the title, such as a share-of-month bar. */
  readonly detail?: ReactNode;
  /** A disclosure chevron: this row opens another screen. */
  readonly chevron?: boolean;
  readonly titleColor?: 'text' | 'tint' | 'danger';
};

/**
 * The standard row: pressable when given `onPress`, a plain row otherwise.
 */
export function ListRow({
  leading,
  title,
  subtitle,
  trailing,
  detail,
  chevron = false,
  titleColor = 'text',
  ...rest
}: ListRowProps) {
  const theme = useTheme();

  return (
    <Pressable
      {...rest}
      style={({ pressed }) => [
        styles.row,
        pressed && rest.onPress !== undefined && { backgroundColor: theme.surfacePressed },
      ]}
    >
      {leading}
      <View style={styles.rowBody}>
        <View style={styles.rowTitleLine}>
          <View style={styles.rowText}>
            <ThemedText type="body" themeColor={titleColor}>
              {title}
            </ThemedText>
            {subtitle !== undefined && subtitle !== null && subtitle !== '' ? (
              <ThemedText type="subheadline" themeColor="textSecondary" numberOfLines={1}>
                {subtitle}
              </ThemedText>
            ) : null}
          </View>
          {typeof trailing === 'string' ? (
            <ThemedText type="body" numeric>
              {trailing}
            </ThemedText>
          ) : (
            trailing
          )}
          {chevron ? <Icon name="chevron.right" color={theme.disabled} size={14} weight="bold" /> : null}
        </View>
        {detail}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: Spacing.md,
    paddingHorizontal: Layout.inset + Spacing.lg,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.sm,
  },
  headerTitle: {
    flexShrink: 1,
  },
  card: {
    marginHorizontal: Layout.inset,
    borderRadius: Radius.card,
    overflow: 'hidden',
  },
  footer: {
    paddingHorizontal: Layout.inset + Spacing.lg,
    paddingTop: Spacing.sm,
  },
  cell: {
    marginHorizontal: Layout.inset,
    overflow: 'hidden',
  },
  roundTop: {
    borderTopLeftRadius: Radius.card,
    borderTopRightRadius: Radius.card,
  },
  roundBottom: {
    borderBottomLeftRadius: Radius.card,
    borderBottomRightRadius: Radius.card,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: Layout.minTouch,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.sm,
  },
  rowTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
});
