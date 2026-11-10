import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { createTestDatabase, type TestDatabase } from '@/data/test-support';
import { DatabaseProvider } from '@/features/database-provider';
import { monthOf, todayIso } from '@/lib/dates';

import { AddExpenseForm } from './add-expense-form';

const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  get router() {
    return { back: mockBack, push: jest.fn() };
  },
}));

let database: TestDatabase;

beforeEach(async () => {
  mockBack.mockClear();
  database = await createTestDatabase();
  await database.categories.seedDefaults();
});

afterEach(async () => {
  await database.close();
});

async function renderForm(): Promise<void> {
  await render(
    <DatabaseProvider
      value={{ db: database.db, categories: database.categories, expenses: database.expenses }}
    >
      <AddExpenseForm />
    </DatabaseProvider>
  );
}

async function storedExpenses() {
  return database.expenses.listByMonth(monthOf(todayIso()));
}

describe('AddExpenseForm', () => {
  it('offers the seeded categories', async () => {
    await renderForm();

    expect(await screen.findByText('Groceries')).toBeTruthy();
    expect(screen.getByText('Eating out')).toBeTruthy();
  });

  it('will not save with no amount and no category', async () => {
    await renderForm();

    await fireEvent.press(screen.getByLabelText('Save expense'));

    await expect(storedExpenses()).resolves.toEqual([]);
    expect(mockBack).not.toHaveBeenCalled();
  });

  it('will not save an amount without a category', async () => {
    await renderForm();

    await fireEvent.changeText(screen.getByLabelText('Amount'), '12.34');
    await fireEvent.press(screen.getByLabelText('Save expense'));

    await expect(storedExpenses()).resolves.toEqual([]);
  });

  it('saves the full core loop and returns to the list', async () => {
    await renderForm();

    await fireEvent.changeText(screen.getByLabelText('Amount'), '12.34');
    await fireEvent.press(await screen.findByText('Groceries'));
    await fireEvent.changeText(screen.getByLabelText('Note'), '  Weekly shop  ');
    await fireEvent.press(screen.getByLabelText('Save expense'));

    await waitFor(() => {
      expect(mockBack).toHaveBeenCalled();
    });

    const stored = await storedExpenses();

    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      amountMinor: 1234,
      spentOn: todayIso(),
      note: 'Weekly shop',
    });
  });

  it.each([['0'], ['0.00'], ['abc'], ['']])('refuses to save the amount %p', async (amount) => {
    await renderForm();

    await fireEvent.changeText(screen.getByLabelText('Amount'), amount);
    await fireEvent.press(await screen.findByText('Groceries'));
    await fireEvent.press(screen.getByLabelText('Save expense'));

    await expect(storedExpenses()).resolves.toEqual([]);
  });

  it('stores the amount as integer cents, not a float', async () => {
    await renderForm();

    await fireEvent.changeText(screen.getByLabelText('Amount'), '0.10');
    await fireEvent.press(await screen.findByText('Groceries'));
    await fireEvent.press(screen.getByLabelText('Save expense'));

    await waitFor(() => {
      expect(mockBack).toHaveBeenCalled();
    });

    const stored = await storedExpenses();

    expect(stored[0].amountMinor).toBe(10);
    expect(Number.isInteger(stored[0].amountMinor)).toBe(true);
  });

  it('steps the date back a day', async () => {
    await renderForm();

    await fireEvent.press(screen.getByLabelText('Previous day'));

    expect(await screen.findByText('Yesterday')).toBeTruthy();
  });

  it('cannot step past today', async () => {
    await renderForm();

    await fireEvent.press(screen.getByLabelText('Next day'));

    expect(screen.getByText('Today')).toBeTruthy();
  });
});
