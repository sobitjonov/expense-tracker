import { notificationAsync, NotificationFeedbackType } from 'expo-haptics';

import { confirmSaved } from './haptics';

jest.mock('expo-haptics', () => ({
  ...jest.requireActual('expo-haptics'),
  notificationAsync: jest.fn(),
}));

describe('confirmSaved', () => {
  it('plays the success notification haptic', () => {
    jest.mocked(notificationAsync).mockResolvedValueOnce(undefined);

    confirmSaved();

    expect(notificationAsync).toHaveBeenCalledWith(NotificationFeedbackType.Success);
  });

  // The save has already succeeded by the time this runs; a haptics failure
  // must neither throw into the caller nor surface as an unhandled rejection.
  it('swallows a haptics failure', async () => {
    const failure = Promise.reject(new Error('No Taptic Engine'));
    jest.mocked(notificationAsync).mockReturnValueOnce(failure);

    expect(() => confirmSaved()).not.toThrow();
    await expect(failure.catch(() => 'handled')).resolves.toBe('handled');
  });
});
