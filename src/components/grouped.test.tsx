import { render, screen } from '@testing-library/react-native';

import { cellPosition, ListRow, SectionHeader } from './grouped';

describe('cellPosition', () => {
  it.each([
    [0, 1, 'only'],
    [0, 3, 'first'],
    [1, 3, 'middle'],
    [2, 3, 'last'],
    [1, 2, 'last'],
  ] as const)('row %i of %i is %s', (index, count, expected) => {
    expect(cellPosition(index, count)).toBe(expected);
  });
});

describe('SectionHeader', () => {
  it('is one heading that reads its title and trailing figure together', async () => {
    await render(<SectionHeader title="Today" trailing="$12.00" />);

    expect(screen.getByRole('header', { name: 'Today, $12.00' })).toBeTruthy();
  });
});

describe('ListRow', () => {
  it('shows a string trailing value as the row amount', async () => {
    await render(<ListRow title="Groceries" trailing="$4.80" />);

    expect(screen.getByText('Groceries')).toBeTruthy();
    expect(screen.getByText('$4.80')).toBeTruthy();
  });

  it('omits an empty subtitle rather than leaving a blank line', async () => {
    await render(<ListRow title="Transport" subtitle="" />);

    expect(screen.toJSON()).not.toBeNull();
    expect(screen.queryByText('')).toBeNull();
  });
});
