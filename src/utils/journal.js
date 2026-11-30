import { STORAGE_KEYS } from './storage-keys.js';

export function getJournalEntries(data) {
  const entries = [];

  try {
    const wb = data[STORAGE_KEYS.wabisabi] ?? { entries: [] };
    (wb.entries || []).forEach(e => entries.push({ id: e.id, type: 'wabisabi', date: e.date, text: e.text, rawText: e.text, photo: e.photo }));
  } catch {}

  try {
    const ma = data[STORAGE_KEYS.mononoaware] ?? { entries: [] };
    (ma.entries || []).forEach(e => entries.push({
      id: e.id, type: 'mononoaware', date: e.date,
      text: e.gratitude || '',
      secondary: e.impermanence,
      secondaryLabel: 'Impermanence',
      rawText: (e.gratitude || '') + ' ' + (e.impermanence || ''),
    }));
  } catch {}

  try {
    const ik = data[STORAGE_KEYS.ikigai] ?? { reflections: [] };
    (ik.reflections || []).forEach(r => {
      let formattedText = [];
      if (r.love) formattedText.push(`• Love: ${r.love}`);
      if (r.goodAt) formattedText.push(`• Good At: ${r.goodAt}`);
      if (r.worldNeeds) formattedText.push(`• World Needs: ${r.worldNeeds}`);
      if (r.paidFor) formattedText.push(`• Paid For: ${r.paidFor}`);

      let text = formattedText.length > 0
        ? formattedText.join('\n\n')
        : (r.insight || '').split(' | ').filter(Boolean).map(item => `• ${item}`).join('\n\n');

      let rawText = [r.love, r.goodAt, r.worldNeeds, r.paidFor].some(Boolean)
        ? [r.love, r.goodAt, r.worldNeeds, r.paidFor].filter(Boolean).join(' ')
        : (r.insight || '').replace(/ \| /g, ' ');

      entries.push({ id: r.id, type: 'ikigai', date: r.date, text, rawText });
    });
  } catch {}

  try {
    const hn = data[STORAGE_KEYS.hansei] ?? { reflections: [] };
    (hn.reflections || []).forEach(r => {
      let formattedText = [];
      if (r.wentWell) formattedText.push(`• Went Well: ${r.wentWell}`);
      if (r.toImprove) formattedText.push(`• To Improve: ${r.toImprove}`);
      if (r.learned) formattedText.push(`• Learned: ${r.learned}`);

      let text = formattedText.length > 0 ? formattedText.join('\n\n') : '';
      let rawText = [r.wentWell, r.toImprove, r.learned].filter(Boolean).join(' ');

      if (text) {
        entries.push({ id: r.id, type: 'hansei', date: r.date, text, rawText });
      }
    });
  } catch {}

  try {
    const oub = data[STORAGE_KEYS.oubaitori] ?? { entries: [] };
    (oub.entries || []).forEach(e => {
      const text = e.comparison || '';
      const secondary = e.reframe || '';
      if (text || secondary) {
        entries.push({
          id: e.id, type: 'oubaitori', date: e.date,
          text: text,
          secondary: secondary,
          secondaryLabel: 'Reframe',
          rawText: text + ' ' + secondary,
        });
      }
    });
  } catch {}

  return entries.sort((a, b) => new Date(b.date) - new Date(a.date));
}
