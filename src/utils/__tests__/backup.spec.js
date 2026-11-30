import { expect, it } from 'vitest';
import { formatJournalBackup, parseBackup } from '../backup.js';

const date = '2026-11-30';

it('accepts existing JSON backups and ignores keys outside practice data', () => {
  const hansei = { reflections: [{ id: 1, date, wentWell: 'Worked well' }] };
  const result = parseBackup(JSON.stringify({ michi_hansei: hansei, michi_pin: 'unrelated' }));
  expect(result).toEqual({ michi_hansei: hansei });
});

it('rejects a malformed included practice even when the rest of the backup is valid', () => {
  expect(() => parseBackup(JSON.stringify({
    michi_wabisabi: { entries: [] },
    michi_kaizen: { habits: [{ id: 2, startDate: date, completedDates: '2026-11-30' }] },
  }))).toThrow('Invalid data for Kaizen');
  expect(() => parseBackup('{"michi_ma":{"sessions":[{"id":1,"date":"2026-02-30","duration":300}]}}'))
    .toThrow('Invalid data for Ma');
  expect(() => parseBackup('{}')).toThrow('No Michi practice data found');
});

it('exports reflection answers, photo placeholders and correctly labeled duration', () => {
  const content = formatJournalBackup({
    michi_hansei: { reflections: [{ id: 1, date, wentWell: 'Worked well', learned: 'Remembered' }] },
    michi_oubaitori: { entries: [{ id: 2, date, comparison: 'My past', reframe: 'My pace' }] },
    michi_mononoaware: { entries: [{ id: 3, date, gratitude: '', impermanence: 'Passing clouds' }] },
    michi_wabisabi: { entries: [{ id: 4, date, photo: 'data:image/png;base64,AA' }] },
    michi_ma: { sessions: [{ id: 5, date, duration: 305 }] },
  });
  for (const text of ['Worked well', 'Remembered', 'My past', 'Reframe: My pace', 'Passing clouds',
    '[Photo attachment]', '5 min 5 sec']) {
    expect(content).toContain(text);
  }
});
