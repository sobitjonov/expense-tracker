import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from './button';

describe('Button', () => {
  it('uses its label as the accessibility label by default', async () => {
    await render(<Button label="Save" onPress={jest.fn()} />);

    expect(screen.getByRole('button', { name: 'Save' })).toBeTruthy();
  });

  it('does not fire while disabled, and says so to VoiceOver', async () => {
    const onPress = jest.fn();
    await render(<Button label="Save" disabled onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Save' }).props.accessibilityState).toMatchObject({
      disabled: true,
    });
  });

  // A second tap during a save would write the expense twice.
  it('blocks presses and hides the label while busy', async () => {
    const onPress = jest.fn();
    await render(<Button label="Save" accessibilityLabel="Save expense" busy onPress={onPress} />);

    await fireEvent.press(screen.getByLabelText('Save expense'));

    expect(onPress).not.toHaveBeenCalled();
    expect(screen.queryByText('Save')).toBeNull();
  });
});
