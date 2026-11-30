import { readJson } from '../composables/useStorage.js';
import { allPractices } from '../data/practices.js';
import { PRACTICE_LISTS, STORAGE_KEYS } from './storage-keys.js';
import { getToday } from './dates.js';

export function isPracticeComplete(id, date, data = readJson(STORAGE_KEYS[id], null)) {
  const records = data?.[PRACTICE_LISTS[id]];
  if (!Array.isArray(records)) return false;
  if (id === 'kaizen' || id === 'gaman') {
    return records.some(record => record?.completedDates?.includes(date));
  }
  return records.some(record => record?.date === date);
}

export function countPractices(date, data) {
  return allPractices.filter(({ id }) => isPracticeComplete(id, date, data && (data[id] ?? null))).length;
}

export function calculateStreak(today = getToday()) {
  let count = 0;
  const date = new Date(today + 'T12:00:00');
  for (let offset = 0; offset < 400; offset++) {
    if (allPractices.some(({ id }) => isPracticeComplete(id, getToday(date)))) {
      count++;
    } else if (offset > 0) {
      break;
    }
    date.setDate(date.getDate() - 1);
  }
  return count;
}

export function getHabitStreak(habit, today = getToday()) {
  let streak = 0;
  const day = new Date(today + 'T12:00:00');
  while (habit.completedDates?.includes(getToday(day))) {
    streak++;
    day.setDate(day.getDate() - 1);
  }
  return streak;
}
