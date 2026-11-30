import { readonly, ref } from 'vue';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { getToday } from '../utils/dates.js';

const enabledKey = 'michi_notifications';
const timeKey = 'michi_reminder_time';
const lastReminderKey = 'michi_reminder_last_date';
const reminderId = 1;
const milestoneId = 2;
const defaultTime = '09:00';
const title = 'Time for your Michi practice';
const body = 'Take a moment to center yourself and practice mindfulness.';

const isEnabled = ref(false);
const reminderTime = ref(defaultTime);
const permission = ref('default');
let queue = Promise.resolve();

function enqueue(action) {
  const result = queue.then(action);
  queue = result.catch(() => {});
  return result;
}

function native() {
  return Capacitor.isNativePlatform();
}

function validTime(time) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
}

async function checkPermission(request = false) {
  if (native()) {
    const { display } = await (request ? LocalNotifications.requestPermissions() : LocalNotifications.checkPermissions());
    permission.value = display;
  } else if ('Notification' in window) {
    permission.value = request && Notification.permission === 'default'
      ? await Notification.requestPermission() : Notification.permission;
  }
  return permission.value === 'granted';
}

function sameSchedule(schedule, hour, minute) {
  return schedule?.on?.hour === hour && schedule.on.minute === minute && schedule.on.second === 0;
}

async function syncNative(enabled, time) {
  const { notifications } = await LocalNotifications.getPending();
  const pending = notifications.find(item => item.id === reminderId);
  if (!enabled || permission.value !== 'granted') {
    if (pending) await LocalNotifications.cancel({ notifications: [{ id: reminderId }] });
    return;
  }

  const [hour, minute] = time.split(':').map(Number);
  if (sameSchedule(pending?.schedule, hour, minute)) return;
  // Scheduling the same ID replaces the existing OS reminder.
  await LocalNotifications.schedule({ notifications: [{
    id: reminderId, title, body, schedule: { on: { hour, minute, second: 0 }, allowWhileIdle: true },
  }] });
}

function checkWebReminder(now = new Date()) {
  if (!isEnabled.value || permission.value !== 'granted') return;
  const [hour, minute] = reminderTime.value.split(':').map(Number);
  const day = getToday(now);
  if (now.getHours() !== hour || now.getMinutes() !== minute || localStorage.getItem(lastReminderKey) === day) return;

  new Notification(title, { body, icon: '/michi.png', tag: 'michi-reminder' });
  localStorage.setItem(lastReminderKey, day);
}

export function refreshNotifications() {
  return enqueue(async () => {
    isEnabled.value = localStorage.getItem(enabledKey) === 'true';
    const time = localStorage.getItem(timeKey);
    reminderTime.value = validTime(time) ? time : defaultTime;
    await checkPermission();
    if (native()) await syncNative(isEnabled.value, reminderTime.value);
    else checkWebReminder();
  });
}

export function checkReminder() {
  if (!native()) {
    // Refresh across tabs and recheck permission without opening a prompt.
    refreshNotifications().catch(error => console.error('Daily reminder check failed', error));
  }
}

export function setReminder(enabled, time = reminderTime.value) {
  return enqueue(async () => {
    if (!validTime(time)) throw new Error('Choose a valid reminder time.');
    if (enabled && !(await checkPermission(true))) return false;
    if (native()) await syncNative(enabled, time);
    localStorage.setItem(enabledKey, String(enabled));
    localStorage.setItem(timeKey, time);
    isEnabled.value = enabled;
    reminderTime.value = time;
    return true;
  });
}

export function resetNotifications() {
  return enqueue(async () => {
    if (native()) await LocalNotifications.cancel({ notifications: [{ id: reminderId }] });
    for (const key of [enabledKey, timeKey, lastReminderKey]) localStorage.removeItem(key);
    isEnabled.value = false;
    reminderTime.value = defaultTime;
  });
}

const milestoneMessages = {
  7: { title: '7 Day Streak!', body: 'One week of consistent practice. Your dedication is growing.' },
  30: { title: '30 Day Streak!', body: 'A full month of mindfulness. You are building lasting change.' },
  100: { title: '100 Day Streak!', body: 'A hundred days of dedication. Your path is deeply rooted.' },
};

async function sendStreakMilestone(streak) {
  const message = milestoneMessages[streak];
  if (!message) return;
  try {
    if (!(await checkPermission())) return;
    if (native()) {
      await LocalNotifications.schedule({ notifications: [{
        id: milestoneId, ...message, schedule: { at: new Date(Date.now() + 1000) },
      }] });
    } else {
      new Notification(message.title, { body: message.body, icon: '/michi.png', tag: 'michi-milestone' });
    }
  } catch (error) {
    console.error('Could not send milestone notification', error);
  }
}

export function useNotifications() {
  return {
    isEnabled: readonly(isEnabled),
    reminderTime: readonly(reminderTime),
    permission: readonly(permission),
    setReminder,
    sendStreakMilestone,
  };
}
