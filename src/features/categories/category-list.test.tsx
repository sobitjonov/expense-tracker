import { render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { createTestDatabase, type TestDatabase } from '@/data/test-support';
import { DatabaseProvider } from '@/features/database-provider';

import { CategoryList } from './category-list';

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
});

afterEach(async () => {
  await database.close();
});

async function renderList(): Promise<void> {
  await render(
    <DatabaseProvider
      value={{ db: database.db, categories: database.categories, expenses: database.expenses }}
    >
      <CategoryList />
    </DatabaseProvider>
  );
}

describe('CategoryList', () => {
  it('lists the seeded categories under Active', async () => {
    await database.categories.seedDefaults();

    await renderList();

    expect(await screen.findByText('Active')).toBeTruthy();
    expect(screen.getByText('Groceries')).toBeTruthy();
    expect(screen.getByText('Entertainment')).toBeTruthy();
  });

  it('shows no Archived section while nothing is archived', async () => {
    await database.categories.seedDefaults();

    await renderList();

    await screen.findByText('Active');

    expect(screen.queryByText('Archived')).toBeNull();
  });

  it('separates archived categories into their own section', async () => {
    // Only two categories on purpose. SectionList virtualises, and its initial
    // render window counts section headers as cells, so a row sitting past
    // that window never mounts in a test where nothing can scroll.
    const retired = await database.categories.create({ name: 'Retired', color: '#AB47BC' });
    await database.categories.create({ name: 'Current', color: '#4CAF50' });
    await database.categories.setArchived(retired.id, true);

    await renderList();

    expect(await screen.findByText('Archived')).toBeTruthy();
    // Still listed, just moved: archiving must not look like deletion.
    expect(screen.getByText('Retired')).toBeTruthy();
    expect(screen.getByText('Current')).toBeTruthy();
  });

  it('offers the add action', async () => {
    await renderList();

    expect(screen.getByLabelText('Add a category')).toBeTruthy();
  });
});
