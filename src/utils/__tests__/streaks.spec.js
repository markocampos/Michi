import { expect, it, vi } from 'vitest';

const store = vi.hoisted(() => ({}));
vi.mock('../../composables/useStorage.js', () => ({
  readJson: (key, fallback) => store[key] ?? fallback,
}));

import { calculateStreak, countPractices, isPracticeComplete } from '../streaks.js';

it('counts Oubaitori consistently in daily progress and streaks', () => {
  store.michi_oubaitori = { entries: [{ date: '2026-11-30' }, { date: '2026-11-29' }, { date: '2026-11-29' }] };
  store.michi_kaizen = { habits: [{ completedDates: ['2026-11-30'] }] };
  expect(isPracticeComplete('oubaitori', '2026-11-30')).toBe(true);
  expect(countPractices('2026-11-30')).toBe(2);
  expect(countPractices('2026-11-29')).toBe(1);
  expect(calculateStreak('2026-11-30')).toBe(2);
  expect(countPractices('2026-12-01')).toBe(0);
  expect(calculateStreak('2026-12-01')).toBe(2);
});
