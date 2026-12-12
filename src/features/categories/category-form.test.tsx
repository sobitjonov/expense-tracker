import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { createTestDatabase, type TestDatabase } from '@/data/test-support';
import { DatabaseProvider } from '@/features/database-provider';
import { confirmSaved } from '@/lib/haptics';

import { CategoryForm } from './category-form';

const mockBack = jest.fn();

jest.mock('@/lib/haptics', () => ({ confirmSaved: jest.fn() }));

jest.mock('expo-router', () => ({
  get router() {
    return { back: mockBack, push: jest.fn() };
  },
}));

let database: TestDatabase;

beforeEach(async () => {
  mockBack.mockClear();
  jest.mocked(confirmSaved).mockClear();
  database = await createTestDatabase();
  await database.categories.seedDefaults();
});

afterEach(async () => {
  jest.restoreAllMocks();
  await database.close();
});

async function renderForm(categoryId?: string): Promise<void> {
  await render(
    <DatabaseProvider
      value={{ db: database.db, categories: database.categories, expenses: database.expenses }}
    >
      <CategoryForm categoryId={categoryId} />
    </DatabaseProvider>
  );
}

async function named(name: string) {
  const all = await database.categories.list({ includeArchived: true });
  return all.find((category) => category.name === name);
}

describe('CategoryForm, creating', () => {
  it('will not save without a name', async () => {
    await renderForm();

    expect(await screen.findByText('Give the category a name')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Save category'));

    expect(mockBack).not.toHaveBeenCalled();
  });

  it('creates a category with the chosen colour', async () => {
    await renderForm();

    await fireEvent.changeText(screen.getByLabelText('Category name'), '  Coffee  ');
    await fireEvent.press(screen.getByLabelText('Purple'));
    await fireEvent.press(screen.getByLabelText('Save category'));

    await waitFor(() => {
      expect(mockBack).toHaveBeenCalled();
    });

    expect(await named('Coffee')).toMatchObject({ color: '#AB47BC', isArchived: false });
  });

  it('reports a duplicate name in plain language', async () => {
    await renderForm();

    await fireEvent.changeText(screen.getByLabelText('Category name'), 'GROCERIES');
    await fireEvent.press(screen.getByLabelText('Save category'));

    // SQLite says "UNIQUE constraint failed", which is not for a person to read.
    expect(await screen.findByText('A category with that name already exists.')).toBeTruthy();
    expect(mockBack).not.toHaveBeenCalled();
  });

  it('offers no archive or delete while creating', async () => {
    await renderForm();

    expect(screen.queryByLabelText('Archive category')).toBeNull();
    expect(screen.queryByLabelText('Delete category')).toBeNull();
  });
});

describe('CategoryForm, editing', () => {
  it('prefills the name and reports that nothing uses it', async () => {
    const [groceries] = await database.categories.list();

    await renderForm(groceries.id);

    expect(await screen.findByDisplayValue('Groceries')).toBeTruthy();
    expect(screen.getByText('Not used by any expense yet')).toBeTruthy();
    expect(screen.getByText('Edit category')).toBeTruthy();
  });

  it('renames and recolours without creating a second category', async () => {
    const [groceries] = await database.categories.list();
    const before = (await database.categories.list()).length;

    await renderForm(groceries.id);
    await fireEvent.changeText(await screen.findByLabelText('Category name'), 'Food shop');
    await fireEvent.press(screen.getByLabelText('Teal'));
    await fireEvent.press(screen.getByLabelText('Save category'));

    await waitFor(() => {
      expect(mockBack).toHaveBeenCalled();
    });

    expect(await named('Food shop')).toMatchObject({ id: groceries.id, color: '#26A69A' });
    await expect(database.categories.list()).resolves.toHaveLength(before);
  });

  it('reports a category that no longer exists', async () => {
    await renderForm('gone');

    expect(await screen.findByText('That category no longer exists')).toBeTruthy();
  });
});

describe('CategoryForm, archive and delete', () => {
  it('deletes a category nothing uses', async () => {
    const spare = await database.categories.create({ name: 'Spare', color: '#000000' });

    await renderForm(spare.id);
    await fireEvent.press(await screen.findByLabelText('Delete category'));

    await waitFor(() => {
      expect(mockBack).toHaveBeenCalled();
    });

    expect(await named('Spare')).toBeUndefined();
  });

  it('offers archive instead of delete once expenses reference it', async () => {
    const [groceries] = await database.categories.list();
    await database.expenses.create({
      amountMinor: 500,
      categoryId: groceries.id,
      spentOn: '2026-11-05',
    });

    await renderForm(groceries.id);

    expect(await screen.findByText('Used by 1 expense')).toBeTruthy();
    expect(screen.queryByLabelText('Delete category')).toBeNull();
    expect(screen.getByLabelText('Archive category')).toBeTruthy();
  });

  it('pluralises the usage count', async () => {
    const [groceries] = await database.categories.list();
    for (const spentOn of ['2026-11-05', '2026-11-06']) {
      await database.expenses.create({ amountMinor: 500, categoryId: groceries.id, spentOn });
    }

    await renderForm(groceries.id);

    expect(await screen.findByText('Used by 2 expenses')).toBeTruthy();
  });

  it('archives a category that is in use, leaving its expenses untouched', async () => {
    const [groceries] = await database.categories.list();
    const expense = await database.expenses.create({
      amountMinor: 500,
      categoryId: groceries.id,
      spentOn: '2026-11-05',
    });

    await renderForm(groceries.id);
    await fireEvent.press(await screen.findByLabelText('Archive category'));

    await waitFor(() => {
      expect(mockBack).toHaveBeenCalled();
    });

    expect(await named('Groceries')).toMatchObject({ isArchived: true });
    await expect(database.expenses.findById(expense.id)).resolves.toEqual(expense);
  });

  it('refuses to archive the last active category and says why', async () => {
    const all = await database.categories.list();
    const [survivor, ...rest] = all;
    for (const category of rest) {
      await database.categories.remove(category.id);
    }

    await renderForm(survivor.id);
    await fireEvent.press(await screen.findByLabelText('Archive category'));

    expect(await screen.findByText('At least one category must stay active.')).toBeTruthy();
    expect(mockBack).not.toHaveBeenCalled();
    await expect(database.categories.list()).resolves.toHaveLength(1);
  });

  it('offers to unarchive an archived category', async () => {
    const [first] = await database.categories.list();
    await database.categories.setArchived(first.id, true);

    await renderForm(first.id);

    expect(await screen.findByLabelText('Unarchive category')).toBeTruthy();
  });
});

describe('CategoryForm, feedback and failures', () => {
  it('plays the success haptic on save', async () => {
    await renderForm();
    await fireEvent.changeText(screen.getByLabelText('Category name'), 'Coffee');
    await fireEvent.press(screen.getByLabelText('Save category'));

    await waitFor(() => {
      expect(mockBack).toHaveBeenCalled();
    });
    expect(confirmSaved).toHaveBeenCalledTimes(1);
  });

  it('plays no haptic for archiving', async () => {
    const groceries = await named('Groceries');

    await renderForm(groceries?.id);
    await fireEvent.press(await screen.findByLabelText('Archive category'));

    await waitFor(() => {
      expect(mockBack).toHaveBeenCalled();
    });
    expect(confirmSaved).not.toHaveBeenCalled();
  });

  it('reports a failed load as an error, not as a deleted category', async () => {
    const groceries = await named('Groceries');
    jest.spyOn(database.categories, 'findById').mockRejectedValueOnce(new Error('database is locked'));

    await renderForm(groceries?.id);

    expect(await screen.findByText('Could not open this category')).toBeTruthy();
    expect(screen.queryByText('That category no longer exists')).toBeNull();
  });
});
