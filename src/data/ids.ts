export type IdGenerator = () => string;

/**
 * Time-ordered, collision-resistant enough for a single user's device.
 *
 * Not a UUID: that would mean adding `expo-crypto`, and nothing in v1 needs
 * global uniqueness. If cloud sync arrives, switch this to UUIDv7 — the
 * generator is injected into the repositories precisely so that swap is local
 * to this file, and so tests can supply deterministic ids.
 */
export const createId: IdGenerator = () => {
  const time = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 10);
  return `${time}${random}`;
};
