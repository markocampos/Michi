import { readonly, ref } from 'vue';
import { getToday } from '../utils/dates.js';

const currentDay = ref(getToday());
const today = readonly(currentDay);

export function refreshToday() {
  currentDay.value = getToday();
}

export function useToday() {
  return today;
}
