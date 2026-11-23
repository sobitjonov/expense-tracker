import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { createTestDatabase, type TestDatabase } from '@/data/test-support';
import { DatabaseProvider } from '@/features/database-provider';
import { monthOf, todayIso } from '@/lib/dates';

import { ExpenseForm } from './expense-form';
import { UNDO_WINDOW_MS, UndoProvider } from './undo-provider';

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

async function renderForm(expenseId?: string): Promise<void> {
  await render(
    <DatabaseProvider
      value={{ db: database.db, categories: database.categories, expenses: database.expenses }}
    >
      <UndoProvider>
        <ExpenseForm expenseId={expenseId} />
      </UndoProvider>
    </DatabaseProvider>
  );
}

async function anExpense() {
  const [groceries] = await database.categories.list();
  return database.expenses.create({
    amountMinor: 1234,
    categoryId: groceries.id,
    spentOn: todayIso(),
    note: 'Weekly shop',
  });
}

async function storedExpenses() {
  return database.expenses.listByMonth(monthOf(todayIso()));
}

describe('ExpenseForm, creating', () => {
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

describe('ExpenseForm, validation', () => {
  it('says what is missing instead of leaving a dead Save button', async () => {
    await renderForm();

    expect(await screen.findByText('Enter an amount')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Amount'), 'abc');
    expect(screen.getByText('That is not a valid amount')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Amount'), '0');
    expect(screen.getByText('That is not a valid amount')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Amount'), '12.34');
    expect(screen.getByText('Choose a category')).toBeTruthy();

    await fireEvent.press(screen.getByText('Groceries'));
    expect(screen.queryByText('Choose a category')).toBeNull();
  });
});

describe('ExpenseForm, editing', () => {
  it('prefills from the stored expense', async () => {
    const created = await anExpense();

    await renderForm(created.id);

    expect(await screen.findByDisplayValue('12.34')).toBeTruthy();
    expect(screen.getByDisplayValue('Weekly shop')).toBeTruthy();
    expect(screen.getByText('Edit expense')).toBeTruthy();
    expect(screen.getByText('Save changes')).toBeTruthy();
  });

  it('saves a changed amount without minting a new row', async () => {
    const created = await anExpense();

    await renderForm(created.id);
    await fireEvent.changeText(await screen.findByLabelText('Amount'), '99.99');
    await fireEvent.press(screen.getByLabelText('Save expense'));

    await waitFor(() => {
      expect(mockBack).toHaveBeenCalled();
    });

    const stored = await storedExpenses();

    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ id: created.id, amountMinor: 9999 });
  });

  it('reports an expense that no longer exists', async () => {
    await renderForm('does-not-exist');

    expect(await screen.findByText('That expense no longer exists')).toBeTruthy();
  });

  it('offers no Delete when creating', async () => {
    await renderForm();

    expect(screen.queryByLabelText('Delete expense')).toBeNull();
  });
});

describe('ExpenseForm, deleting', () => {
  it('deletes without a confirmation dialog, then undo restores it exactly', async () => {
    const created = await anExpense();

    await renderForm(created.id);
    await fireEvent.press(await screen.findByLabelText('Delete expense'));

    await waitFor(() => {
      expect(mockBack).toHaveBeenCalled();
    });
    await expect(database.expenses.findById(created.id)).resolves.toBeNull();

    // The undo offer is the confirmation: nothing was asked before deleting.
    expect(screen.getByText('Expense deleted')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Undo delete'));

    await waitFor(async () => {
      await expect(database.expenses.findById(created.id)).resolves.toEqual(created);
    });
  });

  it('withdraws the undo offer once the window lapses', async () => {
    jest.useFakeTimers();
    try {
      const created = await anExpense();

      await renderForm(created.id);
      await fireEvent.press(await screen.findByLabelText('Delete expense'));

      expect(screen.getByText('Expense deleted')).toBeTruthy();

      await act(async () => {
        jest.advanceTimersByTime(UNDO_WINDOW_MS + 1);
      });

      expect(screen.queryByText('Expense deleted')).toBeNull();
      await expect(database.expenses.findById(created.id)).resolves.toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });
});
