import { fireEvent, render, screen } from '@testing-library/react-native';

import type { Category } from '@/data/types';
import { createTestDatabase, type TestDatabase } from '@/data/test-support';
import { DatabaseProvider } from '@/features/database-provider';
import { CURRENCY_SYMBOL } from '@/lib/money';
import { currentMonth, firstDayOfMonth, formatMonthLabel, shiftMonths } from '@/lib/dates';

import { MonthSummary } from './month-summary';

jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual('react');
  return {
    useFocusEffect: (callback: () => void) => useEffect(callback, [callback]),
    router: { back: jest.fn(), push: jest.fn() },
  };
});

let database: TestDatabase;
let groceries: Category;
let transport: Category;

const thisMonth = currentMonth();
const lastMonth = shiftMonths(thisMonth, -1);

beforeEach(async () => {
  database = await createTestDatabase();
  groceries = await database.categories.create({ name: 'Groceries', color: '#4CAF50' });
  transport = await database.categories.create({ name: 'Transport', color: '#42A5F5' });
});

afterEach(async () => {
  jest.restoreAllMocks();
  await database.close();
});

async function renderSummary(): Promise<void> {
  await render(
    <DatabaseProvider
      value={{ db: database.db, categories: database.categories, expenses: database.expenses }}
    >
      <MonthSummary />
    </DatabaseProvider>
  );
}

describe('MonthSummary', () => {
  it('opens on the current month', async () => {
    await renderSummary();

    expect(await screen.findByText(formatMonthLabel(thisMonth))).toBeTruthy();
  });

  it('shows an empty state for a month with nothing in it', async () => {
    await renderSummary();

    expect(await screen.findByText(`Nothing logged in ${formatMonthLabel(thisMonth)}.`)).toBeTruthy();
    expect(screen.getByLabelText(`Total spent, ${CURRENCY_SYMBOL}0.00`)).toBeTruthy();
  });

  it('shows the month total and the breakdown, biggest first', async () => {
    const day = firstDayOfMonth(thisMonth);
    await database.expenses.create({ amountMinor: 1000, categoryId: groceries.id, spentOn: day });
    await database.expenses.create({ amountMinor: 1010, categoryId: groceries.id, spentOn: day });
    await database.expenses.create({ amountMinor: 490, categoryId: transport.id, spentOn: day });

    await renderSummary();

    // 10.00 + 10.10 + 4.90 exactly, with no float drift.
    expect(await screen.findByLabelText(`Total spent, ${CURRENCY_SYMBOL}25.00`)).toBeTruthy();
    expect(screen.getByText(`${CURRENCY_SYMBOL}20.10`)).toBeTruthy();
    expect(screen.getByText(`${CURRENCY_SYMBOL}4.90`)).toBeTruthy();
    expect(screen.getByText('80%')).toBeTruthy();
    expect(screen.getByText('20%')).toBeTruthy();
  });

  it('cannot move past the current month', async () => {
    await renderSummary();
    await screen.findByText(formatMonthLabel(thisMonth));

    await fireEvent.press(screen.getByLabelText('Next month'));

    expect(screen.getByText(formatMonthLabel(thisMonth))).toBeTruthy();
  });

  it('steps back a month and loads that month instead', async () => {
    const day = firstDayOfMonth(lastMonth);
    await database.expenses.create({ amountMinor: 777, categoryId: transport.id, spentOn: day });

    await renderSummary();
    await screen.findByText(formatMonthLabel(thisMonth));

    await fireEvent.press(screen.getByLabelText('Previous month'));

    expect(await screen.findByText(formatMonthLabel(lastMonth))).toBeTruthy();
    expect(await screen.findByLabelText(`Total spent, ${CURRENCY_SYMBOL}7.77`)).toBeTruthy();
  });

  it('can step forward again once it is behind the current month', async () => {
    await renderSummary();
    await screen.findByText(formatMonthLabel(thisMonth));

    await fireEvent.press(screen.getByLabelText('Previous month'));
    await screen.findByText(formatMonthLabel(lastMonth));

    await fireEvent.press(screen.getByLabelText('Next month'));

    expect(await screen.findByText(formatMonthLabel(thisMonth))).toBeTruthy();
  });

  it('keeps an archived category in the breakdown', async () => {
    const day = firstDayOfMonth(thisMonth);
    await database.expenses.create({ amountMinor: 300, categoryId: groceries.id, spentOn: day });
    // A second category, so the month total differs from the archived one's.
    await database.expenses.create({ amountMinor: 100, categoryId: transport.id, spentOn: day });
    await database.categories.setArchived(groceries.id, true);

    await renderSummary();

    expect(await screen.findByText('Groceries')).toBeTruthy();
    expect(screen.getByText(`${CURRENCY_SYMBOL}3.00`)).toBeTruthy();
    expect(screen.getByLabelText(`Total spent, ${CURRENCY_SYMBOL}4.00`)).toBeTruthy();
  });
});

describe('MonthSummary, states and VoiceOver', () => {
  it('steps months as one adjustable control', async () => {
    await renderSummary();

    const switcher = await screen.findByRole('adjustable', { name: 'Month' });
    expect(switcher.props.accessibilityValue).toEqual({ text: formatMonthLabel(thisMonth) });

    await fireEvent(switcher, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });

    expect(screen.getByRole('adjustable', { name: 'Month' }).props.accessibilityValue).toEqual({
      text: formatMonthLabel(lastMonth),
    });
  });

  it('reads each category bar as one sentence', async () => {
    await database.expenses.create({
      amountMinor: 2500,
      categoryId: groceries.id,
      spentOn: firstDayOfMonth(thisMonth),
      note: null,
    });

    await renderSummary();

    expect(await screen.findByLabelText(`Groceries, ${CURRENCY_SYMBOL}25.00, 100 percent`)).toBeTruthy();
  });

  it('offers a retry when the summary fails to load', async () => {
    jest.spyOn(database.expenses, 'listByMonth').mockRejectedValueOnce(new Error('database is locked'));

    await renderSummary();

    expect(await screen.findByText('Could not load the summary')).toBeTruthy();

    await fireEvent.press(screen.getByText('Try again'));

    expect(await screen.findByLabelText(`Total spent, ${CURRENCY_SYMBOL}0.00`)).toBeTruthy();
  });
});
