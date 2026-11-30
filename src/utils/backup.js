import { allPractices } from '../data/practices.js';
import { getToday } from './dates.js';
import { getJournalEntries } from './journal.js';
import { PRACTICE_LISTS, STORAGE_KEYS } from './storage-keys.js';

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    getToday(new Date(value + 'T12:00:00')) === value;
}

const textFields = {
  ikigai: ['love', 'goodAt', 'worldNeeds', 'paidFor', 'insight'],
  wabisabi: ['text'],
  mononoaware: ['gratitude', 'impermanence'],
  hansei: ['wentWell', 'toImprove', 'learned'],
  oubaitori: ['comparison', 'reframe'],
  kaizen: ['name'],
  gaman: ['name', 'jp', 'challengeId', 'status'],
};

function validRecord(id, record) {
  if (!isObject(record) || !['string', 'number'].includes(typeof record.id)) return false;
  if ((textFields[id] ?? []).some(field => record[field] != null && typeof record[field] !== 'string')) return false;
  if (id === 'kaizen' || id === 'gaman') {
    return isDate(record.startDate) && Array.isArray(record.completedDates) && record.completedDates.every(isDate) &&
      (id !== 'gaman' || (Number.isInteger(record.goalDays) && record.goalDays > 0 &&
        ['active', 'completed'].includes(record.status)));
  }
  if (!isDate(record.date)) return false;
  if (id === 'ma' || id === 'shinrin') {
    return Number.isFinite(record.duration) && record.duration >= 0 &&
      (record.sensoryNotes == null || (isObject(record.sensoryNotes) &&
        Object.values(record.sensoryNotes).every(note => typeof note === 'string')));
  }
  return id !== 'wabisabi' || record.photo == null ||
    (typeof record.photo === 'string' && (record.photo === '' || record.photo.startsWith('data:image/')));
}

export function parseBackup(content) {
  const source = JSON.parse(content);
  if (!isObject(source)) throw new Error('Invalid Michi backup.');
  const data = {};
  for (const { id, name } of allPractices) {
    const key = STORAGE_KEYS[id];
    if (!Object.hasOwn(source, key)) continue;
    const group = source[key];
    const records = group?.[PRACTICE_LISTS[id]];
    if (!isObject(group) || !Array.isArray(records) || !records.every(record => validRecord(id, record))) {
      throw new Error('Invalid data for ' + name + '.');
    }
    data[key] = group;
  }
  if (!Object.keys(data).length) throw new Error('No Michi practice data found.');
  return data;
}

function formatDuration(seconds) {
  const whole = Math.floor(seconds);
  return Math.floor(whole / 60) + ' min ' + whole % 60 + ' sec';
}

export function formatJournalBackup(data) {
  const lines = ['My Michi Journal', '=================', ''];
  const entries = getJournalEntries(data);
  for (const { id, name } of allPractices) {
    const records = data[STORAGE_KEYS[id]]?.[PRACTICE_LISTS[id]];
    if (!records?.length) continue;
    lines.push('--- ' + name + ' ---', '');

    if (id === 'kaizen' || id === 'gaman') {
      for (const record of records) {
        lines.push(record.name ?? name, 'Started: ' + record.startDate);
        if (record.completedDates?.length) lines.push('Completed: ' + record.completedDates.join(', '));
        lines.push('');
      }
    } else if (id === 'ma' || id === 'shinrin') {
      for (const record of records) {
        lines.push('Date: ' + record.date, 'Duration: ' + formatDuration(record.duration));
        for (const [sense, note] of Object.entries(record.sensoryNotes ?? {})) {
          if (note) lines.push(sense.charAt(0).toUpperCase() + sense.slice(1) + ': ' + note);
        }
        lines.push('');
      }
    } else {
      for (const entry of entries.filter(entry => entry.type === id)) {
        lines.push('Date: ' + entry.date);
        if (entry.text) lines.push(entry.text);
        if (entry.secondary) lines.push(entry.secondaryLabel + ': ' + entry.secondary);
        if (entry.photo) lines.push('[Photo attachment]');
        lines.push('');
      }
    }
  }
  return lines.join('\n');
}
