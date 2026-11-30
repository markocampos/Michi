<template>
  <Teleport to="body">
    <transition name="modal-fade">
      <div
        class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-charcoal/40 backdrop-blur-sm"
        @click.self="$emit('close')"
      >
        <div
          class="bg-white rounded-3xl w-full max-w-md shadow-xl overflow-hidden flex flex-col max-h-[85vh]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="recap-title"
        >
          <div class="p-6 pb-4 border-b border-gray-100/50 flex-shrink-0 flex items-center justify-between">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-full bg-forest/10 flex items-center justify-center">
                <Icon icon="lucide:calendar-range" class="w-5 h-5 text-forest" />
              </div>
              <div>
                <h2 id="recap-title" class="text-xl font-bold text-charcoal">Michi Weekly</h2>
                <p class="text-xs text-muted font-medium tracking-widest uppercase">{{ weekRange }}</p>
              </div>
            </div>
            <button @click="$emit('close')" aria-label="Close weekly recap" class="text-muted hover:text-charcoal transition-colors">
              <Icon icon="lucide:x" class="w-5 h-5" />
            </button>
          </div>

          <div class="p-6 overflow-y-auto flex-1 overscroll-contain space-y-6">
            <div class="flex items-center justify-between gap-1 pb-1">
              <span
                v-for="(d, i) in weekDays"
                :key="i"
                class="flex-1 flex flex-col items-center gap-1.5"
              >
                <span class="text-[10px] font-bold uppercase text-muted">{{ d.label }}</span>
                <span
                  class="w-3.5 h-3.5 rounded-full transition-colors"
                  :class="d.active ? 'bg-forest shadow-sm' : 'bg-gray-100 border border-gray-200'"
                ></span>
              </span>
            </div>

            <!-- Headline stats -->
            <div class="grid grid-cols-3 gap-3">
              <div class="bg-gray-50/80 rounded-2xl p-4 text-center border border-gray-100/50">
                <p class="text-2xl font-bold text-forest-dark">{{ entryCount }}</p>
                <p class="text-[10px] uppercase tracking-wider font-bold text-muted mt-1">Entries</p>
              </div>
              <div class="bg-gray-50/80 rounded-2xl p-4 text-center border border-gray-100/50">
                <p class="text-2xl font-bold text-charcoal">{{ activeDays }}<span class="text-base text-muted font-semibold">/7</span></p>
                <p class="text-[10px] uppercase tracking-wider font-bold text-muted mt-1">Days</p>
              </div>
              <div class="bg-gray-50/80 rounded-2xl p-4 text-center border border-gray-100/50">
                <p class="text-lg font-bold text-torii truncate leading-tight">{{ topTypeLabel }}</p>
                <p class="text-[10px] uppercase tracking-wider font-bold text-muted mt-1">Most</p>
              </div>
            </div>

            <!-- Message -->
            <div class="relative bg-forest/5 rounded-2xl p-5 border border-forest/15 overflow-hidden">
              <Icon icon="lucide:quote" class="absolute -top-2 -left-2 w-16 h-16 text-forest/10 -rotate-12" />
              <h4 class="relative text-xs font-bold uppercase tracking-wider text-muted mb-2">Your Week in Reflection</h4>
              <p class="relative text-sm text-charcoal/80 leading-relaxed italic">{{ recapMessage }}</p>
            </div>

            <!-- Highlights -->
            <div v-if="highlightedEntries.length > 0">
              <h4 class="text-xs font-bold uppercase tracking-wider text-muted mb-3">Week Highlights</h4>
              <div class="space-y-3">
                <router-link
                  v-for="entry in highlightedEntries"
                  :key="entry.id"
                  to="/journal"
                  @click="$emit('close')"
                  class="block glass rounded-2xl p-4 border border-gray-100/50 hover:shadow-md transition-all"
                >
                  <div class="flex items-center justify-between mb-2">
                    <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md" :class="typeClasses[entry.type]">
                      {{ typeLabels[entry.type] }}
                    </span>
                    <span class="text-xs font-medium text-muted">{{ formatDate(entry.date) }}</span>
                  </div>
                  <p class="text-sm text-charcoal leading-relaxed line-clamp-3 whitespace-pre-wrap">
                    <template v-if="!['ikigai', 'hansei'].includes(entry.type)">"</template>{{ (entry.text || entry.rawText || '').slice(0, 120) }}<template v-if="!['ikigai', 'hansei'].includes(entry.type)">"</template>
                  </p>
                </router-link>
              </div>
            </div>

            <div v-else class="text-center py-2">
              <p class="text-sm text-muted italic">No reflections captured this week yet.</p>
            </div>
          </div>

          <!-- Footer actions -->
          <div class="p-5 border-t border-gray-100/50 flex gap-3">
            <button
              @click="exportRecap"
              :disabled="exporting"
              class="flex-1 bg-forest text-white rounded-xl text-sm font-medium hover:bg-forest-dark transition-colors flex items-center justify-center gap-2 py-3 shadow-sm disabled:opacity-50"
            >
              <Icon icon="lucide:image" class="w-4 h-4" />
              {{ exporting ? 'Preparing...' : 'Share Recap' }}
            </button>
            <button
              @click="$emit('close')"
              class="flex-1 bg-gray-100 text-charcoal rounded-xl text-sm font-medium hover:bg-gray-200 transition-colors py-3"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </transition>

    <!-- Hidden card export template -->
    <div
      v-if="exporting"
      ref="exportCard"
      class="absolute top-0 left-0 w-[1080px] min-h-[1080px] flex flex-col items-center p-20 pointer-events-none overflow-hidden"
      style="z-index: -9999; background: linear-gradient(160deg, #FBFBF7 0%, #EFEFE7 55%, #E7E7DE 100%);"
      aria-hidden="true"
    >
      <!-- Decorative elements -->
      <span class="absolute -right-16 -top-20 text-[420px] leading-none font-bold text-forest/[0.05] select-none">道</span>
      <span class="absolute left-8 bottom-24 w-40 h-40 rounded-full border-[24px] border-forest/[0.04] select-none"></span>
      <span class="absolute right-16 top-40 w-6 h-6 rounded-full bg-earth/10 select-none"></span>

      <!-- Header -->
      <div class="relative w-full flex flex-col items-center text-center shrink-0">
        <div class="flex items-center justify-center mb-5">
          <img src="/logo-foreground.svg" class="h-28" style="object-fit: contain;" alt="Michi Logo" />
        </div>
        <span class="text-sm font-bold tracking-[0.5em] uppercase text-muted mb-3">Weekly Reflection</span>
        <h2 class="text-7xl font-bold text-charcoal mb-2">Michi's Week</h2>
        <div class="flex items-center gap-4 mt-2">
          <span class="text-base font-medium text-forest tracking-widest">振り返り</span>
          <span class="w-1 h-1 rounded-full bg-earth/40"></span>
          <span class="px-5 py-1.5 rounded-full bg-white/70 border border-white/70 shadow-sm text-xl font-medium text-charcoal">{{ weekRange }}</span>
        </div>
      </div>

      <!-- Body -->
      <div class="relative w-full max-w-[820px] mt-10 shrink-0">
        <!-- Activity strip -->
        <div class="bg-white/85 px-10 py-7 rounded-3xl shadow-xl border border-white/70 mb-6">
          <div class="flex items-end justify-between px-1">
            <span
              v-for="(d, i) in weekDays"
              :key="i"
              class="flex flex-col items-center gap-2 flex-1"
            >
              <span class="text-sm font-bold uppercase text-muted">{{ d.label }}</span>
              <span
                class="rounded-full transition-colors"
                :class="d.active ? 'bg-forest' : 'bg-gray-100 border border-gray-200'"
                style="width: 22px; height: 22px;"
              ></span>
            </span>
          </div>
        </div>

        <!-- Stats -->
        <div class="grid grid-cols-3 gap-5 mb-6">
          <div class="bg-white/80 border border-white/70 rounded-3xl py-6 px-4 text-center shadow-lg" style="box-shadow: 0 10px 30px -18px rgba(34,34,34,0.4);">
            <p class="text-6xl font-bold text-forest-dark leading-none">{{ entryCount }}</p>
            <p class="mt-2 text-base uppercase tracking-widest font-bold text-muted">Entries</p>
          </div>
          <div class="bg-white/80 border border-white/70 rounded-3xl py-6 px-4 text-center shadow-lg" style="box-shadow: 0 10px 30px -18px rgba(34,34,34,0.4);">
            <p class="text-6xl font-bold text-charcoal leading-none">{{ activeDays }}<span class="text-3xl text-muted font-semibold">/7</span></p>
            <p class="mt-2 text-base uppercase tracking-widest font-bold text-muted">Days</p>
          </div>
          <div class="bg-white/70 border border-white/70 rounded-3xl py-6 px-4 text-center shadow-lg flex flex-col items-center justify-center" style="box-shadow: 0 10px 30px -18px rgba(34,34,34,0.4);">
            <p class="text-3xl font-bold text-torii leading-none truncate max-w-full">{{ topTypeLabel }}</p>
            <p class="mt-2 text-base uppercase tracking-widest font-bold text-muted">Most</p>
          </div>
        </div>

        <!-- Zen message -->
        <div class="bg-forest/4 rounded-3xl px-8 py-6 border-l-4 border-forest/40 mb-6" style="background: rgba(91,123,94,0.05);">
          <span class="text-sm uppercase tracking-widest font-bold text-forest mb-2 block">Your Week in Reflection</span>
          <p class="text-2xl leading-relaxed text-charcoal/85 italic">{{ recapMessage }}</p>
        </div>

        <!-- Highlights -->
        <div v-if="cardHighlights.length > 0">
          <span class="text-sm uppercase tracking-widest font-bold text-muted mb-4 block">Week Highlights</span>
          <div class="space-y-4">
            <div
              v-for="entry in cardHighlights"
              :key="'card-' + entry.id"
              class="p-6 rounded-2xl border-l-4 border"
              :class="borderClasses[entry.type]"
              style="background: rgba(255,255,255,0.78); border-color: rgba(0,0,0,0.06);"
            >
              <div class="flex items-center justify-between mb-2">
                <span class="font-bold tracking-wider uppercase" :class="accentTextClasses[entry.type]">{{ typeLabels[entry.type] }}</span>
                <span class="text-base font-medium text-muted">{{ formatDate(entry.date) }}</span>
              </div>
              <p class="text-xl leading-relaxed text-charcoal/85 whitespace-pre-wrap overflow-hidden">
                <template v-if="!['ikigai', 'hansei'].includes(entry.type)">"</template>{{ (entry.text || entry.rawText || '').slice(0, 150) }}<template v-if="!['ikigai', 'hansei'].includes(entry.type)">"</template>
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div class="relative mt-auto pt-10 flex flex-col items-center shrink-0">
        <p class="text-lg text-forest italic mb-4">"The path is the path"</p>
        <span class="text-3xl font-bold tracking-widest text-charcoal">Michi</span>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue';
import { Icon } from '@iconify/vue';
import { toPng } from 'html-to-image';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { getLastNDays, formatDate as formatDateUtil, getWeekdayLabel } from '../utils/dates.js';
import { useToday } from '../composables/useToday.js';
import { useToast } from '../composables/useToast.js';

const props = defineProps({
  entries: { type: Array, required: true }
});

defineEmits(['close']);

const exporting = ref(false);
const exportCard = ref(null);
const { showToast } = useToast();

onMounted(() => {
  document.body.style.overflow = 'hidden';
});
onUnmounted(() => {
  document.body.style.overflow = '';
});

const today = useToday();
const weekDates = computed(() => getLastNDays(7, today.value));

const weekEntries = computed(() => {
  const dates = weekDates.value;
  return props.entries.filter(e => dates.includes(e.date));
});

const entryCount = computed(() => weekEntries.value.length);

const activeDays = computed(() => new Set(weekEntries.value.map(e => e.date)).size);

const weekDays = computed(() => {
  const activeSet = new Set(weekEntries.value.map(e => e.date));
  return weekDates.value.map(date => ({
    label: getWeekdayLabel(date),
    active: activeSet.has(date),
    date,
  }));
});

const typeCounts = computed(() => {
  const counts = {};
  weekEntries.value.forEach(e => {
    counts[e.type] = (counts[e.type] || 0) + 1;
  });
  return counts;
});

const topType = computed(() => {
  return Object.entries(typeCounts.value).sort((a, b) => b[1] - a[1])[0]?.[0] || 'none';
});

const typeLabels = {
  wabisabi: 'Wabi-sabi',
  mononoaware: 'Mono no aware',
  ikigai: 'Ikigai',
  hansei: 'Hansei',
  oubaitori: 'Oubaitori',
};
const topTypeLabel = computed(() => typeLabels[topType.value] || '—');

const typeClasses = {
  wabisabi: 'bg-earth/20 text-earth-dark',
  mononoaware: 'bg-torii/10 text-torii',
  ikigai: 'bg-forest/20 text-forest-dark',
  hansei: 'bg-gray-500/10 text-gray-700',
  oubaitori: 'bg-forest/10 text-forest',
};
const borderClasses = {
  wabisabi: 'border-earth',
  mononoaware: 'border-torii',
  ikigai: 'border-forest',
  hansei: 'border-gray-400',
  oubaitori: 'border-forest',
};
const accentTextClasses = {
  wabisabi: 'text-earth-dark',
  mononoaware: 'text-torii',
  ikigai: 'text-forest-dark',
  hansei: 'text-gray-700',
  oubaitori: 'text-forest',
};

const sortedWeekEntries = computed(() => {
  return [...weekEntries.value].sort((a, b) => new Date(b.date) - new Date(a.date));
});

const highlightedEntries = computed(() => sortedWeekEntries.value.slice(0, 3));

const cardHighlights = computed(() => sortedWeekEntries.value.slice(0, 2));

const recapMessage = computed(() => {
  if (entryCount.value === 0) {
    return "A quiet week, and that is a valid way to walk the path. Even stillness is practice — your journey continues tomorrow.";
  }
  if (activeDays.value >= 5) {
    return "A truly dedicated week. Your reflections show a mind in constant motion toward growth — this is the essence of Kaizen, slow improvement toward a remarkable whole.";
  }
  if (topType.value === 'hansei') {
    return "You closed your days with honest reflection. Endings examined become beginnings understood — your path grows clearer with each look back.";
  }
  if (entryCount.value <= 2) {
    return "You captured a few fleeting moments. Even one genuine reflection can outweigh a hundred forgotten days — quality over quantity always.";
  }
  return "You wove a steady thread of awareness through your week. Kept gently, reflected honestly, each entry becomes a step on the long path.";
});

function weekRangeText() {
  const dates = weekDates.value;
  try {
    const start = formatDateUtil(dates[0], { year: 'numeric' });
    const endRaw = new Date(dates[dates.length - 1] + 'T00:00:00');
    const end = endRaw.toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' });
    const startRaw = new Date(dates[0] + 'T00:00:00');
    const startMonth = startRaw.toLocaleDateString('en', { month: 'short' });
    if (startRaw.getMonth() === endRaw.getMonth()) {
      return `${startMonth} ${startRaw.getDate()} — ${endRaw.getDate()}, ${endRaw.getFullYear()}`;
    }
    return `${start} — ${end}`;
  } catch {
    return 'This Week';
  }
}
const weekRange = computed(() => weekRangeText());

async function exportRecap() {
  exporting.value = true;
  showToast('Generating your weekly recap...', 'info');

  await nextTick();
  setTimeout(async () => {
    try {
      if (!exportCard.value) return;
      const dataUrl = await toPng(exportCard.value, {
        cacheBust: true,
        skipFonts: true,
        width: 1080,
        pixelRatio: 1,
      });

      if (Capacitor.isNativePlatform()) {
        const base64Data = dataUrl.split(',')[1];
        const fileName = `michi-weekly-${weekDates.value[0]}-to-${weekDates.value[6]}.png`;
        const result = await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Cache,
        });
        await Share.share({
          title: 'Share my Michi Weekly Recap',
          url: result.uri,
        });
        showToast('Weekly recap shared!', 'success');
      } else {
        const link = document.createElement('a');
        link.download = `michi-weekly-${weekDates.value[0]}-to-${weekDates.value[6]}.png`;
        link.href = dataUrl;
        link.click();
        showToast('Weekly recap saved!', 'success');
      }
    } catch (err) {
      console.error('Recap export error:', err);
      showToast('Failed to export recap.', 'error');
    } finally {
      exporting.value = false;
    }
  }, 700);
}

function formatDate(dateStr) {
  return formatDateUtil(dateStr);
}
</script>