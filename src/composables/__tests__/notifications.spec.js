import { beforeEach, expect, it, vi } from 'vitest';

const plugin = vi.hoisted(() => ({
  checkPermissions: vi.fn(),
  requestPermissions: vi.fn(),
  getPending: vi.fn(),
  schedule: vi.fn(),
  cancel: vi.fn(),
}));

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true } }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: plugin }));

beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  localStorage.clear();
  plugin.checkPermissions.mockResolvedValue({ display: 'granted' });
  plugin.requestPermissions.mockResolvedValue({ display: 'granted' });
  plugin.getPending.mockResolvedValue({ notifications: [] });
  plugin.schedule.mockResolvedValue(undefined);
  plugin.cancel.mockResolvedValue(undefined);
});

it('creates, reconciles, changes and cancels one recurring native reminder', async () => {
  const { refreshNotifications, setReminder, resetNotifications } = await import('../useNotifications.js');
  expect(await setReminder(true, '08:42')).toBe(true);
  const reminder = plugin.schedule.mock.calls[0][0].notifications[0];
  expect(reminder.schedule.on).toEqual({ hour: 8, minute: 42, second: 0 });

  plugin.getPending.mockResolvedValue({ notifications: [reminder] });
  await refreshNotifications();
  expect(plugin.schedule).toHaveBeenCalledTimes(1);
  await setReminder(true, '12:30');
  expect(plugin.schedule.mock.calls[1][0].notifications[0]).toMatchObject({
    id: reminder.id, schedule: { on: { hour: 12, minute: 30, second: 0 } },
  });

  await setReminder(false);
  expect(plugin.cancel).toHaveBeenCalledWith({ notifications: [{ id: reminder.id }] });
  await resetNotifications();
  expect(localStorage.getItem('michi_notifications')).toBeNull();
});

it('leaves reminders off when native permission is declined', async () => {
  plugin.requestPermissions.mockResolvedValue({ display: 'denied' });
  const { setReminder } = await import('../useNotifications.js');
  expect(await setReminder(true)).toBe(false);
  expect(plugin.schedule).not.toHaveBeenCalled();
  expect(localStorage.getItem('michi_notifications')).toBeNull();
});
