import { describe, it, expect } from 'vitest';
import * as E from '../modules/email-updates/emailUpdates';

const T0 = Date.UTC(2026, 11, 29, 12);
const DAY = 24 * 60 * 60 * 1000;
const ctx = (sessions = 3, now = T0): E.EmailCardContext => ({ sessions, now, onboarding: false, busy: false, purchasing: false });

function memory() {
  const data = new Map<string, string>();
  return { data, getItem: async (k: string) => data.get(k) ?? null, setItem: async (k: string, v: string) => { data.set(k, v); } };
}

describe('Optional email updates eligibility', () => {
  it.each([0, 1, 2])('does not show in session %i', (n) => {
    expect(E.shouldShowEmailCard(E.defaultEmailUpdates(), ctx(n))).toBe(false);
  });

  it.each([3, 4, 20])('shows from the third session onward (session %i)', (n) => {
    expect(E.shouldShowEmailCard(E.defaultEmailUpdates(), ctx(n))).toBe(true);
  });

  it.each(['onboarding', 'busy', 'purchasing'] as const)('does not interrupt the player during %s', (key) => {
    expect(E.shouldShowEmailCard(E.defaultEmailUpdates(), { ...ctx(), [key]: true })).toBe(false);
  });

  it('snoozes for exactly 30 days and remembers the snooze after a restart', async () => {
    const store = memory();
    const dismissed = E.dismissEmailCard(E.defaultEmailUpdates(), T0);
    expect(dismissed.dismissedUntil).toBe(T0 + 30 * DAY);
    expect(dismissed.dismissals).toBe(1);
    await E.saveEmailUpdates(store, dismissed);
    const s = await E.loadEmailUpdates(store);
    expect(E.shouldShowEmailCard(s, ctx(3, T0))).toBe(false);
    expect(E.shouldShowEmailCard(s, ctx(4, T0 + 29 * DAY))).toBe(false);
    expect(E.shouldShowEmailCard(s, ctx(4, T0 + 30 * DAY - 1))).toBe(false);
    expect(E.shouldShowEmailCard(s, ctx(4, T0 + 30 * DAY))).toBe(true);
    expect(E.shouldShowEmailCard(s, ctx(2, T0 + 31 * DAY))).toBe(false);

    const again = E.dismissEmailCard(s, T0 + 31 * DAY);
    expect(again.dismissals).toBe(2);
    expect(E.shouldShowEmailCard(again, ctx(5, T0 + 61 * DAY - 1))).toBe(false);
    expect(E.shouldShowEmailCard(again, ctx(5, T0 + 61 * DAY))).toBe(true);
  });

  it('snoozes for 30 days when the subscription page is opened without confirmation', () => {
    const s = E.markEmailBrowserOpened(E.defaultEmailUpdates(), T0);
    expect(s.subscribed).toBe(false);
    expect(E.shouldShowEmailCard(s, ctx(3, T0 + 30 * DAY - 1))).toBe(false);
    expect(E.shouldShowEmailCard(s, ctx(3, T0 + 30 * DAY))).toBe(true);
  });

  it('never shows again once subscribed, including after a restart', async () => {
    const store = memory();
    const pending = E.markEmailBrowserOpened(E.defaultEmailUpdates(), T0);
    const subscribed = E.markEmailSubscribed(pending, T0 + 1);
    expect(subscribed.browserPending).toBe(false);
    await E.saveEmailUpdates(store, subscribed);
    const s = await E.loadEmailUpdates(store);
    for (const days of [0, 30, 31, 365, 3650]) {
      expect(E.shouldShowEmailCard(s, ctx(3, T0 + days * DAY))).toBe(false);
      expect(E.shouldShowEmailCard(s, ctx(100, T0 + days * DAY))).toBe(false);
    }
    expect(E.markEmailBrowserOpened(s, T0 + 40 * DAY)).toEqual(s);
    expect(E.markEmailSubscribed(s, T0 + 40 * DAY)).toEqual(s);
  });

  it('recovers safely from corrupt stored data', async () => {
    const store = memory();
    store.data.set(E.EMAIL_UPDATES_KEY, '{broken');
    expect(await E.loadEmailUpdates(store)).toEqual(E.defaultEmailUpdates());
  });

  it('builds an encoded Modern Life subscription link', () => {
    expect(E.subscribeFallbackUrl(' Player+News@Example.com ')).toBe('https://modernlifemagazine.substack.com/subscribe?email=player%2Bnews%40example.com');
  });
});
