<template>
  <div class="min-h-screen w-full overflow-x-hidden bg-gray-100/50 flex justify-center transition-colors duration-500">
    <div class="w-full max-w-[1440px] bg-gradient-to-br from-warm-white via-[#F5F5F0] to-[#EAEAE2] min-h-screen relative shadow-2xl pb-[calc(64px+env(safe-area-inset-bottom,0px))] md:pb-0 md:grid md:grid-cols-[80px_1fr] overflow-x-hidden">
      <!-- Settings gear (mobile only) -->
      <router-link
        v-if="showNav && route.name !== 'settings' && route.name !== 'practice'"
        to="/settings"
        class="fixed z-50 w-11 h-11 rounded-full glass border border-gray-100/50 shadow-sm flex items-center justify-center text-muted hover:text-charcoal hover:shadow-md transition-all md:hidden settings-btn"
        aria-label="Settings"
      >
        <Icon icon="lucide:settings" class="w-5 h-5" />
      </router-link>
      <BottomNav v-if="showNav" />
      <Toast />
      <FloatingActionButton />
      <main
        ref="swipeContainer"
        id="michi-content"
        class="min-h-screen overflow-x-hidden relative grid"
        :class="!showNav ? 'md:col-span-2' : ''"
        tabindex="-1"
        :style="swiping ? { transform: `translateX(${swipeOffset}px)`, transition: 'none' } : {}"
      >
        <div v-if="error" class="p-8 text-center" style="grid-area: 1/1">
          <Icon icon="lucide:alert-triangle" class="w-12 h-12 text-torii mx-auto mb-4" />
          <h2 class="text-lg font-semibold text-charcoal mb-2">Something went wrong</h2>
          <p class="text-sm text-muted mb-4">{{ error.message }}</p>
          <button @click="error = null" aria-label="Dismiss error and try again" class="px-4 py-2 bg-forest text-white rounded-xl text-sm font-medium hover:bg-forest-dark transition-colors">
            Try again
          </button>
        </div>
        <router-view v-else v-slot="{ Component, route: viewRoute }">
          <transition :name="getTransition(viewRoute)">
            <div :key="viewRoute.fullPath" style="grid-area: 1/1" class="w-full">
              <component :is="Component" />
            </div>
          </transition>
        </router-view>
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, onErrorCaptured, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Icon } from '@iconify/vue';
import BottomNav from './components/BottomNav.vue';
import Toast from './components/Toast.vue';
import FloatingActionButton from './components/FloatingActionButton.vue';
import { useSwipeNavigation } from './composables/useSwipeNavigation.js';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { checkReminder, refreshNotifications } from './composables/useNotifications.js';
import { refreshToday } from './composables/useToday.js';

const route = useRoute();
const router = useRouter();
const error = ref(null);

let midnightTimer;
let reminderTimer;
let appListener;
let backListener;
function refreshDay() {
  clearTimeout(midnightTimer);
  refreshToday();
  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  midnightTimer = setTimeout(refreshDay, midnight.getTime() - Date.now());
}

function refresh() {
  refreshDay();
  refreshNotifications().catch(error => console.error('Could not refresh reminders', error));
}

onMounted(() => {
  refresh();
  if (!Capacitor.isNativePlatform()) reminderTimer = setInterval(checkReminder, 15000);
  window.addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', refresh);

  if (Capacitor.isNativePlatform()) {
    appListener = CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) refresh();
    });
    backListener = CapacitorApp.addListener('backButton', () => {
      const rootRoutes = ['home', 'practices', 'journal', 'growth', 'onboarding', 'pin'];
      if (rootRoutes.includes(route.name)) CapacitorApp.exitApp();
      else router.back();
    });
  }
});

onUnmounted(() => {
  clearTimeout(midnightTimer);
  clearInterval(reminderTimer);
  window.removeEventListener('focus', refresh);
  document.removeEventListener('visibilitychange', refresh);
  appListener?.then(listener => listener.remove()).catch(() => {});
  backListener?.then(listener => listener.remove()).catch(() => {});
});

const showNav = computed(() => {
  return route.name !== 'onboarding' && route.name !== 'pin';
});

// Swipe navigation
const { isSwiping: swiping, swipeOffset, containerRef: swipeContainer } = useSwipeNavigation();

// Tab order for determining slide direction
const tabIndexMap = {
  '/': 0,
  '/practices': 1,
  '/journal': 2,
  '/growth': 3,
};

// Track the previous path to determine direction
let prevPath = route.fullPath;

function getTransition(viewRoute) {
  const fromIndex = tabIndexMap[prevPath] ?? null;
  const toIndex = tabIndexMap[viewRoute.fullPath] ?? null;

  // Update prevPath for next navigation
  prevPath = viewRoute.fullPath;

  // If either route has no tab index, use fade
  if (fromIndex === null || toIndex === null) return 'fade';
  if (fromIndex === toIndex) return 'fade';

  // Slide direction: moving right in tab order = slide-left (content enters from right)
  return toIndex > fromIndex ? 'slide-left' : 'slide-right';
}

onErrorCaptured((err) => {
  error.value = err;
  return false;
});
</script>
