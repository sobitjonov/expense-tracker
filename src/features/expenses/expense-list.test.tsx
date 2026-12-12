import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactElement } from 'react';

import { createTestDatabase, type TestDatabase } from '@/data/test-support';
import { DatabaseProvider } from '@/features/database-provider';
import { CURRENCY_SYMBOL } from '@/lib/money';
import { UndoProvider } from './undo-provider';
import { formatMonthLabel, monthOf, todayIso } from '@/lib/dates';

import { ExpenseList } from './expense-list';

// expo-router needs a navigation tree that does not exist in a unit test.
// useFocusEffect becomes a plain effect, which is what it reduces to on a
// screen that is mounted and focused.
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual('react');
  return {
    useFocusEffect: (callback: () => void) => useEffect(callback, [callback]),
    Link: ({ children }: { children: ReactElement }) => children,
    router: { back: jest.fn(), push: jest.fn() },
  };
});

let database: TestDatabase;

beforeEach(async () => {
  database = await createTestDatabase();
  await database.categories.seedDefaults();
});

afterEach(async () => {
  jest.restoreAllMocks();
  await database.close();
});

async function renderList(): Promise<void> {
  await render(
    <DatabaseProvider
      value={{ db: database.db, categories: database.categories, expenses: database.expenses }}
    >
      <UndoProvider><ExpenseList /></UndoProvider>
    </DatabaseProvider>
  );
}

describe('ExpenseList', () => {
  it('shows the empty state on a fresh install', async () => {
    await renderList();

    expect(await screen.findByText('Nothing logged this month')).toBeTruthy();
  });

  it('always offers the add action', async () => {
    await renderList();

    expect(screen.getByLabelText('Add an expense')).toBeTruthy();
  });

  it('lists an expense with its category and formatted amount', async () => {
    const [groceries] = await database.categories.list();
    await database.expenses.create({
      amountMinor: 1234,
      categoryId: groceries.id,
      spentOn: todayIso(),
      note: 'Weekly shop',
    });

    await renderList();

    expect(await screen.findByText('Groceries')).toBeTruthy();
    expect(screen.getByText('Weekly shop')).toBeTruthy();
    expect(screen.getAllByText(`${CURRENCY_SYMBOL}12.34`).length).toBeGreaterThan(0);
  });

  it('heads today with Today and shows the day total', async () => {
    const [groceries] = await database.categories.list();
    const today = todayIso();

    await database.expenses.create({ amountMinor: 1000, categoryId: groceries.id, spentOn: today });
    await database.expenses.create({ amountMinor: 1010, categoryId: groceries.id, spentOn: today });

    await renderList();

    expect(await screen.findByText('Today')).toBeTruthy();
    // The day total is exact: 10.00 + 10.10, not 20.099999.
    // Asked of the day heading: the month card above the list shows the same
    // figure when every expense falls on one day.
    expect(
      screen.getByRole('header', { name: `Today, ${CURRENCY_SYMBOL}20.10 total` })
    ).toBeTruthy();
  });
});

describe('ExpenseList, states and VoiceOver', () => {
  it('offers a retry when the expenses fail to load', async () => {
    jest.spyOn(database.expenses, 'listByMonth').mockRejectedValueOnce(new Error('database is locked'));

    await renderList();

    expect(await screen.findByText('Could not load your expenses')).toBeTruthy();
    expect(screen.getByText('database is locked')).toBeTruthy();

    await fireEvent.press(screen.getByText('Try again'));

    expect(await screen.findByText('Nothing logged this month')).toBeTruthy();
  });

  it('reads a row as category, amount and note, and a day as a heading with its total', async () => {
    const [groceries] = await database.categories.list();
    await database.expenses.create({
      amountMinor: 1234,
      categoryId: groceries.id,
      spentOn: todayIso(),
      note: 'Weekly shop',
    });

    await renderList();

    expect(await screen.findByLabelText(`Groceries, ${CURRENCY_SYMBOL}12.34, Weekly shop`)).toBeTruthy();
    expect(screen.getByRole('header', { name: `Today, ${CURRENCY_SYMBOL}12.34 total` })).toBeTruthy();
  });

  it('opens with the month total in a card that links to the breakdown', async () => {
    const [groceries] = await database.categories.list();
    await database.expenses.create({ amountMinor: 1234, categoryId: groceries.id, spentOn: todayIso() });
    await database.expenses.create({ amountMinor: 766, categoryId: groceries.id, spentOn: todayIso() });

    await renderList();

    expect(
      await screen.findByRole('button', {
        name: `${formatMonthLabel(monthOf(todayIso()))}, ${CURRENCY_SYMBOL}20.00 spent`,
      })
    ).toBeTruthy();
  });

  it('opens an expense, and the breakdown, when tapped', async () => {
    const [groceries] = await database.categories.list();
    const created = await database.expenses.create({
      amountMinor: 450,
      categoryId: groceries.id,
      spentOn: todayIso(),
      note: 'Coffee',
    });

    await renderList();
    await fireEvent.press(await screen.findByLabelText(`Groceries, ${CURRENCY_SYMBOL}4.50, Coffee`));

    expect(router.push).toHaveBeenCalledWith({ pathname: '/expense/[id]', params: { id: created.id } });

    await fireEvent.press(screen.getByRole('button', { name: /spent$/ }));

    expect(router.push).toHaveBeenCalledWith('/summary');
  });
});
