<template>
  <div class="px-5 pt-12 pb-8 md:px-8 md:pt-14 lg:px-12 lg:pt-16">
    <h1 class="text-2xl font-bold text-charcoal mb-2 md:text-3xl lg:text-4xl">Settings</h1>
    <p class="text-sm text-muted mb-8">Customize your experience</p>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <!-- Security -->
      <div class="glass rounded-2xl p-5 shadow-sm border border-gray-100/50">
        <h2 class="font-semibold text-charcoal mb-4 flex items-center gap-2">
          <Icon icon="lucide:lock" class="w-5 h-5 text-forest" />
          Security
        </h2>
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <div>
              <p class="font-medium text-charcoal">PIN Lock</p>
              <p class="text-xs text-muted">{{ pinEnabled ? 'Journal is protected' : 'Journal is open to all' }}</p>
            </div>
            <button
              @click="togglePin"
              :disabled="!pinReady"
              :aria-label="pinEnabled ? 'Disable PIN Lock' : 'Enable PIN Lock'"
              :aria-pressed="pinEnabled"
              class="relative w-12 h-7 shrink-0 rounded-full transition-colors duration-300"
              :class="pinEnabled ? 'bg-forest' : 'bg-gray-300'"
            >
              <span
                class="absolute top-0.5 left-0.5 w-6 h-6 bg-white rounded-full shadow-md transition-transform duration-300"
                :class="pinEnabled ? 'translate-x-5' : 'translate-x-0'"
              />
            </button>
          </div>
          <button
            v-if="pinEnabled"
            @click="changePin"
            :disabled="!pinReady"
            class="w-full py-3 px-4 glass rounded-xl border border-gray-100/50 text-charcoal font-medium hover:shadow-md transition-all flex items-center gap-3"
          >
            <Icon icon="lucide:key-round" class="w-5 h-5 text-forest" />
            Change PIN
          </button>
        </div>
      </div>

      <!-- Disable PIN modal (Teleported to body, single-root-safe) -->
      <DangerConfirmModal
        :show="showDisablePinModal"
        title="Disable PIN Lock?"
        description="Your journal will no longer be protected. Anyone with your phone can read your entries. Enter your current PIN to confirm."
        confirm-phrase="DISABLE"
        confirm-label="Remove PIN"
        icon="lucide:lock-open"
        :require-pin="true"
        :stored-pin="currentPinValue"
        @confirm="executePinDisable"
        @cancel="showDisablePinModal = false"
      />

      <!-- Notifications -->
      <div class="glass rounded-2xl p-5 shadow-sm border border-gray-100/50">
        <h2 class="font-semibold text-charcoal mb-4 flex items-center gap-2">
          <Icon icon="lucide:bell" class="w-5 h-5 text-forest" />
          Notifications
        </h2>
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <div>
              <p class="font-medium text-charcoal">Daily Reminder</p>
              <p class="text-xs text-muted">Get reminded to practice each day</p>
            </div>
            <button
              @click="updateReminder(!notificationsEnabled)"
              :disabled="updatingReminder"
              :aria-label="notificationsEnabled ? 'Disable daily reminder' : 'Enable daily reminder'"
              :aria-pressed="notificationsEnabled"
              class="relative w-12 h-7 rounded-full transition-colors duration-300"
              :class="notificationsEnabled ? 'bg-forest' : 'bg-gray-300'"
            >
              <span
                class="absolute top-0.5 left-0.5 w-6 h-6 bg-white rounded-full shadow-md transition-transform duration-300 flex items-center justify-center"
                :class="notificationsEnabled ? 'translate-x-5' : 'translate-x-0'"
              >
                <Icon icon="lucide:bell" class="w-3.5 h-3.5" :class="notificationsEnabled ? 'text-forest' : 'text-muted'" />
              </span>
            </button>
          </div>

          <div v-if="notificationsEnabled">
            <label for="reminder-time" class="text-sm text-muted block mb-2">Remind me at</label>
            <input
              id="reminder-time"
              :value="reminderTime"
              @change="updateReminderTime"
              :disabled="updatingReminder"
              type="time"
              class="w-full p-3 glass rounded-xl border border-gray-100/50 text-charcoal focus:outline-none focus:border-forest transition-colors"
            />
          </div>

          <p v-if="notificationsEnabled && notificationPermission === 'denied'" class="text-xs text-torii">
            Notifications are blocked. Enable them in your device or browser settings.
          </p>
        </div>
      </div>

      <!-- Appearance -->
      <div class="glass rounded-2xl p-6 shadow-sm border border-gray-100/50 relative overflow-hidden group">
        <div class="absolute inset-0 bg-gradient-to-br from-charcoal/5 to-transparent pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity" />
        <h2 class="text-sm font-bold tracking-wider text-muted uppercase mb-4 flex items-center gap-2">
          <Icon icon="lucide:moon" class="w-4 h-4" /> Appearance
        </h2>
        
        <div class="flex items-center justify-between">
          <div>
            <div class="flex items-center gap-2">
              <p class="font-medium text-charcoal">Night Reflection Mode</p>
              <span class="px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-widest bg-forest/20 text-forest-dark border border-forest/20">Beta</span>
            </div>
            <p class="text-xs text-muted">Deep, OLED-friendly dark palette</p>
          </div>
          <button
            @click="toggleDarkMode"
            :aria-label="isDarkMode ? 'Disable dark mode' : 'Enable dark mode'"
            :aria-pressed="isDarkMode"
            class="hidden lg:block relative w-12 h-7 shrink-0 rounded-full transition-colors duration-300"
            :class="isDarkMode ? 'bg-charcoal' : 'bg-gray-300'"
          >
            <span
              class="absolute top-0.5 left-0.5 w-6 h-6 bg-white rounded-full shadow-md transition-transform duration-300 flex items-center justify-center"
              :class="isDarkMode ? 'translate-x-5' : 'translate-x-0'"
            >
              <Icon :icon="isDarkMode ? 'lucide:moon' : 'lucide:sun'" class="w-3.5 h-3.5" :class="isDarkMode ? 'text-charcoal' : 'text-muted'" />
            </span>
          </button>
          <div class="lg:hidden text-[10px] font-bold uppercase tracking-wider text-muted bg-gray-100 border border-gray-200 px-2 py-1 rounded-md shrink-0">
            In Development
          </div>
        </div>
        
        <div class="flex items-center justify-between mt-6 pt-6 border-t border-gray-100/50">
          <div>
            <div class="flex items-center gap-2">
              <p class="font-medium text-charcoal">Quick Action Button</p>
            </div>
            <p class="text-xs text-muted">Show the floating action button</p>
          </div>
          <button
            @click="toggleFab"
            :aria-label="showFabSetting ? 'Hide quick action button' : 'Show quick action button'"
            :aria-pressed="showFabSetting"
            class="relative w-12 h-7 shrink-0 rounded-full transition-colors duration-300"
            :class="showFabSetting ? 'bg-forest' : 'bg-gray-300'"
          >
            <span
              class="absolute top-0.5 left-0.5 w-6 h-6 bg-white rounded-full shadow-md transition-transform duration-300 flex items-center justify-center"
              :class="showFabSetting ? 'translate-x-5' : 'translate-x-0'"
            />
          </button>
        </div>
      </div>

      <!-- General Settings -->
      <div class="glass rounded-2xl p-5 shadow-sm border border-gray-100/50">
        <h2 class="font-semibold text-charcoal mb-4 flex items-center gap-2">
          <Icon icon="lucide:sliders-horizontal" class="w-5 h-5 text-forest" />
          General
        </h2>
        <div class="space-y-4">
          <!-- Haptic Feedback -->
          <div class="flex items-center justify-between">
            <div>
              <p class="font-medium text-charcoal">Haptic Feedback</p>
              <p class="text-xs text-muted">Vibrate on important actions</p>
            </div>
            <button
              @click="toggleHaptics"
              :aria-label="hapticsEnabled ? 'Disable haptic feedback' : 'Enable haptic feedback'"
              :aria-pressed="hapticsEnabled"
              class="relative w-12 h-7 rounded-full transition-colors duration-300"
              :class="hapticsEnabled ? 'bg-forest' : 'bg-gray-300'"
            >
              <span
                class="absolute top-0.5 left-0.5 w-6 h-6 bg-white rounded-full shadow-md transition-transform duration-300"
                :class="hapticsEnabled ? 'translate-x-5' : 'translate-x-0'"
              />
            </button>
          </div>


          

        </div>
      </div>

      <!-- Data -->
      <div class="glass rounded-2xl p-5 shadow-sm border border-gray-100/50">
        <h2 class="font-semibold text-charcoal mb-4 flex items-center gap-2">
          <Icon icon="lucide:database" class="w-5 h-5 text-forest" />
          Data
        </h2>
        <div class="space-y-3">
          <button
            @click="handleExportClick('json')"
            :disabled="dataBusy || !pinReady"
            class="w-full py-3 px-4 glass rounded-xl border border-gray-100/50 text-charcoal font-medium hover:shadow-md transition-all flex items-center gap-3"
          >
            <Icon icon="lucide:download" class="w-5 h-5 text-forest" />
            Export Backup (JSON)
          </button>
          <button
            @click="handleExportClick('text')"
            :disabled="dataBusy || !pinReady"
            class="w-full py-3 px-4 glass rounded-xl border border-gray-100/50 text-charcoal font-medium hover:shadow-md transition-all flex items-center gap-3"
          >
            <Icon icon="lucide:file-text" class="w-5 h-5 text-forest" />
            Export Journal (Text)
          </button>
          <button
            @click="fileInput?.click()"
            :disabled="dataBusy"
            class="w-full py-3 px-4 glass rounded-xl border border-gray-100/50 text-charcoal font-medium hover:shadow-md transition-all flex items-center gap-3"
          >
            <Icon icon="lucide:upload" class="w-5 h-5 text-forest" />
            Import Backup File
          </button>
          <input
            ref="fileInput"
            type="file"
            accept=".json"
            class="hidden"
            @change="importData"
          />
        </div>
      </div>

      <!-- Danger Zone -->
      <div class="glass rounded-2xl p-5 shadow-sm border border-torii/20">
        <h2 class="font-semibold text-torii mb-4 flex items-center gap-2">
          <Icon icon="lucide:alert-triangle" class="w-5 h-5" />
          Danger Zone
        </h2>
        <p class="text-xs text-muted mb-4 leading-relaxed">
          Permanently deletes all your practices, journal entries, habits, and streaks.
          <span class="font-medium text-charcoal">This cannot be undone.</span>
        </p>
        <button
          @click="showResetModal = true"
          :disabled="dataBusy || !pinReady"
          class="w-full py-3 px-4 rounded-xl border border-torii/30 text-torii font-medium hover:bg-torii/10 transition-colors flex items-center justify-center gap-2"
        >
          <Icon icon="lucide:trash-2" class="w-4 h-4" />
          Delete All Data
        </button>
      </div>

      <!-- What's New & Updates -->
      <div class="glass rounded-2xl p-5 shadow-sm border border-gray-100/50">
        <h2 class="font-semibold text-charcoal mb-4 flex items-center gap-2">
          <Icon icon="lucide:sparkles" class="w-5 h-5 text-forest" />
          Updates
        </h2>

        <!-- Update available banner -->
        <div v-if="updateAvailable" class="mb-4 p-3 rounded-xl bg-forest/10 border border-forest/20">
          <div class="flex items-center gap-2 mb-1">
            <Icon icon="lucide:download" class="w-4 h-4 text-forest" />
            <span class="text-sm font-medium text-forest">Update available: {{ latestVersion }}</span>
          </div>
          <p class="text-xs text-muted ml-6 mb-2">You're on v{{ currentVersion }}.</p>
          <button @click="openUpdate" aria-label="Download update" class="ml-6 px-3 py-1.5 bg-forest text-white text-xs font-semibold rounded-lg hover:bg-forest-dark transition-colors">
            Get Update
          </button>
        </div>

        <!-- LTS version banner -->
        <div v-else-if="isLtsVersion" class="mb-4 p-3 rounded-xl bg-torii/10 border border-torii/20">
          <div class="flex items-center gap-2 mb-1">
            <Icon icon="lucide:shield-check" class="w-4 h-4 text-torii" />
            <span class="text-sm font-medium text-torii">LTS Version Active</span>
          </div>
          <p class="text-xs text-muted ml-6">You are running a newer LTS build (v{{ currentVersion }}). The latest stable is {{ latestVersion }}.</p>
        </div>

        <div v-if="checkingUpdate" class="flex items-center gap-2 mb-4 text-xs text-muted">
          <Icon icon="lucide:loader-2" class="w-3 h-3 animate-spin" />
          Checking for updates...
        </div>

        <button
          @click="showWhatsNewModal = true"
          class="w-full py-3 px-4 glass rounded-xl border border-gray-100/50 text-charcoal font-medium hover:shadow-md transition-all flex items-center justify-between group"
        >
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 rounded-lg bg-forest/10 flex items-center justify-center">
              <Icon icon="lucide:list" class="w-4 h-4 text-forest" />
            </div>
            <span>View Changelog</span>
          </div>
          <Icon icon="lucide:chevron-right" class="w-5 h-5 text-muted group-hover:text-charcoal transition-colors" />
        </button>
      </div>

      <!-- Report Bug -->
      <a
        @click.prevent="openBrowser('https://docs.google.com/forms/d/e/1FAIpQLSepq23K7zdpna7vnVNf33DTmARZIvwApHiDxvDU7OFXk6T0fA/viewform?usp=header')"
        href="https://docs.google.com/forms/d/e/1FAIpQLSepq23K7zdpna7vnVNf33DTmARZIvwApHiDxvDU7OFXk6T0fA/viewform?usp=header"
        class="glass rounded-2xl p-5 shadow-sm border border-gray-100/50 flex items-center gap-3 hover:shadow-md transition-shadow self-start cursor-pointer"
      >
        <div class="w-10 h-10 rounded-xl bg-torii/10 flex items-center justify-center flex-shrink-0">
          <Icon icon="lucide:bug" class="w-5 h-5 text-torii" />
        </div>
        <div class="flex-1">
          <p class="font-medium text-charcoal">Report a Bug</p>
          <p class="text-xs text-muted">Found something wrong? Let us know.</p>
        </div>
        <Icon icon="lucide:external-link" class="w-4 h-4 text-muted" />
      </a>

      <!-- Feedback -->
      <a
        @click.prevent="openBrowser('https://docs.google.com/forms/d/e/1FAIpQLScDVtrA4qK66yHuMk7MT_89UxvvTwPFoNFeBaAaVRj7g-UDzA/viewform?usp=header')"
        href="https://docs.google.com/forms/d/e/1FAIpQLScDVtrA4qK66yHuMk7MT_89UxvvTwPFoNFeBaAaVRj7g-UDzA/viewform?usp=header"
        class="glass rounded-2xl p-5 shadow-sm border border-gray-100/50 flex items-center gap-3 hover:shadow-md transition-shadow self-start cursor-pointer"
      >
        <div class="w-10 h-10 rounded-xl bg-forest/10 flex items-center justify-center flex-shrink-0">
          <Icon icon="lucide:message-square" class="w-5 h-5 text-forest" />
        </div>
        <div class="flex-1">
          <p class="font-medium text-charcoal">Feedback</p>
          <p class="text-xs text-muted">Have a suggestion? Let us know.</p>
        </div>
        <Icon icon="lucide:external-link" class="w-4 h-4 text-muted" />
      </a>

      <!-- About -->
      <div class="glass rounded-2xl p-5 shadow-sm border border-gray-100/50">
        <h2 class="font-semibold text-charcoal mb-4 flex items-center gap-2">
          <Icon icon="lucide:info" class="w-5 h-5 text-forest" />
          About
        </h2>
        <div class="space-y-3 text-sm">
          <div class="flex justify-between items-center pb-2 border-b border-gray-100/50">
            <span class="text-muted flex items-center gap-2"><Icon icon="lucide:tag" class="w-4 h-4" /> Version</span>
            <span class="font-mono text-charcoal font-medium">v{{ currentVersion }}</span>
          </div>
          <div class="flex justify-between items-center pb-2 border-b border-gray-100/50">
            <span class="text-muted flex items-center gap-2"><Icon icon="lucide:user" class="w-4 h-4" /> Maker</span>
            <span class="text-charcoal font-medium">Mark Ocampos</span>
          </div>
          <div class="flex justify-between items-center pb-2 border-b border-gray-100/50">
            <span class="text-muted flex items-center gap-2"><Icon icon="lucide:mail" class="w-4 h-4" /> Email</span>
            <a href="mailto:contact.markocampos@gmail.com" class="text-forest hover:underline font-medium">Contact</a>
          </div>
          <div class="flex justify-between items-center pb-2 border-b border-gray-100/50">
            <span class="text-muted flex items-center gap-2"><Icon icon="lucide:shield-check" class="w-4 h-4" /> Privacy Policy</span>
            <router-link to="/privacy" class="text-forest hover:underline font-medium">Read</router-link>
          </div>
          <div class="flex justify-between items-center pb-2 border-b border-gray-100/50">
            <span class="text-muted flex items-center gap-2"><Icon icon="lucide:github" class="w-4 h-4" /> GitHub</span>
            <a @click.prevent="openBrowser('https://github.com/markocampos')" href="https://github.com/markocampos" class="text-forest hover:underline font-medium cursor-pointer">@markocampos</a>
          </div>
          <div class="flex justify-between items-center pb-2 border-b border-gray-100/50">
            <span class="text-muted flex items-center gap-2"><Icon icon="simple-icons:discord" class="w-4 h-4" /> Discord</span>
            <a @click.prevent="openBrowser('https://discord.gg/VPmyBvEBeM')" href="https://discord.gg/VPmyBvEBeM" class="text-forest hover:underline font-medium cursor-pointer">Community</a>
          </div>
          <div class="flex justify-between items-center">
            <span class="text-muted flex items-center gap-2"><Icon icon="lucide:heart" class="w-4 h-4" /> Support</span>
            <a @click.prevent="openBrowser('https://sociabuzz.com/markocampos/tribe')" href="https://sociabuzz.com/markocampos/tribe" class="text-forest hover:underline font-medium cursor-pointer">SociaBuzz</a>
          </div>
        </div>
      </div>
    </div>

    <!-- What's New Modal -->
    <WhatsNewModal
      :show="showWhatsNewModal"
      :releases="releases"
      :current-version="'v' + currentVersion"
      :latest-version="latestVersion"
      :update-available="updateAvailable"
      @close="showWhatsNewModal = false"
    />

    <dialog
      ref="restoreDialog"
      aria-labelledby="restore-heading"
      class="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-white p-6 text-charcoal shadow-2xl backdrop:bg-charcoal/50"
      @close="pendingBackup = null"
    >
      <h2 id="restore-heading" class="mb-2 text-lg font-semibold">Restore backup?</h2>
      <p class="mb-3 text-sm text-muted">These practice histories will be replaced. Other practice histories will stay as they are.</p>
      <ul class="mb-4 list-inside list-disc text-sm">
        <li v-for="practice in backupPractices" :key="practice.id">{{ practice.name }}</li>
      </ul>
      <div class="flex gap-3">
        <button autofocus class="flex-1 rounded-xl border border-gray-200 py-3" @click="restoreDialog.close()">Cancel</button>
        <button class="flex-1 rounded-xl bg-forest py-3 text-white" @click="executeImport">Restore backup</button>
      </div>
    </dialog>

    <!-- Hardened data reset modal -->
    <DangerConfirmModal
      :show="showResetModal"
      title="Delete All Data?"
      description="This will permanently erase all your practices, journal entries, habits, streaks, and settings. Your data cannot be recovered."
      confirm-phrase="DELETE MY DATA"
      confirm-label="Delete Everything"
      icon="lucide:trash-2"
      :require-pin="!!pinEnabled"
      :stored-pin="currentPinValue"
      @confirm="executeReset"
      @cancel="showResetModal = false"
    />

    <!-- Export PIN verification modal -->
    <DangerConfirmModal
      :show="showExportPinModal"
      title="Verify Identity"
      description="Enter your PIN to export your journal data."
      icon="lucide:lock"
      :require-pin="true"
      :stored-pin="currentPinValue"
      :skip-phrase="true"
      @confirm="executeExport"
      @cancel="showExportPinModal = false"
    />
  </div>

</template>

<script setup>
import { computed, ref, shallowRef, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { Icon } from '@iconify/vue';
import { STORAGE_KEYS } from '../utils/storage-keys.js';
import { readPinHash, setJournalVerified } from '../utils/pin.js';
import { formatJournalBackup, parseBackup } from '../utils/backup.js';
import { getToday } from '../utils/dates.js';
import { allPractices } from '../data/practices.js';
import { clearAllStorage, readBackup, restoreBackup } from '../composables/useStorage.js';
import { resetNotifications, useNotifications } from '../composables/useNotifications.js';
import { triggerHaptic } from '../utils/haptics.js';
import { openBrowser } from '../utils/browser.js';
import { useToast } from '../composables/useToast.js';

import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import pkg from '../../package.json';
import DangerConfirmModal from '../components/DangerConfirmModal.vue';
import WhatsNewModal from '../components/WhatsNewModal.vue';

const isNative = Capacitor.isNativePlatform();

const router = useRouter();

const { isEnabled: notificationsEnabled, reminderTime, permission: notificationPermission, setReminder } = useNotifications();
const { showToast } = useToast();

const fileInput = ref(null);
const dataBusy = ref(false);
const updatingReminder = ref(false);
const restoreDialog = ref(null);
const pendingBackup = shallowRef(null);
const backupPractices = computed(() =>
  allPractices.filter(({ id }) => Object.hasOwn(pendingBackup.value ?? {}, STORAGE_KEYS[id]))
);
const pinEnabled = ref(Boolean(localStorage.getItem('michi_pin')));
const pinReady = ref(false);
const currentPinValue = ref('');
const showResetModal = ref(false);
const showDisablePinModal = ref(false);
const showExportPinModal = ref(false);
const showWhatsNewModal = ref(false);
const exportTypePending = ref('');
const updateAvailable = ref(false);
const isLtsVersion = ref(false);

const isDarkMode = ref(localStorage.getItem('michi_dark_mode') === 'true');
const showFabSetting = ref(localStorage.getItem('michi_show_fab') === 'true');

function toggleFab() {
  showFabSetting.value = !showFabSetting.value;
  localStorage.setItem('michi_show_fab', showFabSetting.value);
  window.dispatchEvent(new Event('michi_fab_setting_changed'));
}

function toggleDarkMode() {
  isDarkMode.value = !isDarkMode.value;
  localStorage.setItem('michi_dark_mode', isDarkMode.value);
  if (isDarkMode.value) {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
  
  if (Capacitor.isNativePlatform()) {
    import('@capacitor/status-bar').then(({ StatusBar, Style }) => {
      StatusBar.setStyle({ style: isDarkMode.value ? Style.Dark : Style.Light }).catch(()=>{});
      StatusBar.setBackgroundColor({ color: isDarkMode.value ? '#000000' : '#FAFAF8' }).catch(()=>{});
    });
  }
}
const checkingUpdate = ref(false);
const latestVersion = ref('');
const apkDownloadUrl = ref('');
const currentVersion = pkg.version;

const hapticsEnabled = ref(localStorage.getItem('michi_haptics') !== 'false');

function toggleHaptics() {
  hapticsEnabled.value = !hapticsEnabled.value;
  localStorage.setItem('michi_haptics', hapticsEnabled.value.toString());
  if (hapticsEnabled.value) triggerHaptic();
  showToast(hapticsEnabled.value ? 'Haptic feedback enabled' : 'Haptic feedback disabled', 'info');
}

const GITHUB_REPO = 'markocampos/michi';

function compareSemver(v1, v2) {
  const sanitize = v => (v || '').replace(/^v/, '');
  const p1 = sanitize(v1).split('.').map(Number);
  const p2 = sanitize(v2).split('.').map(Number);
  
  for (let i = 0; i < Math.max(p1.length, p2.length); i++) {
    const num1 = p1[i] || 0;
    const num2 = p2[i] || 0;
    if (num1 > num2) return 1;
    if (num1 < num2) return -1;
  }
  return 0;
}

async function checkForUpdates() {
  checkingUpdate.value = true;
  try {
    const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`);
    if (res.ok) {
      const data = await res.json();
      latestVersion.value = data.tag_name;
      
      const comp = compareSemver(data.tag_name, currentVersion);
      updateAvailable.value = comp > 0;
      isLtsVersion.value = comp < 0;

      const apk = data.assets?.find(a => a.name.endsWith('.apk'));
      if (apk) apkDownloadUrl.value = apk.browser_download_url;
    }
  } catch {
    // silently fail — offline or no releases yet
  }
  checkingUpdate.value = false;
}

function openUpdate() {
  if (apkDownloadUrl.value) {
    openBrowser(apkDownloadUrl.value);
  } else {
    openBrowser('https://markocampos.github.io/Michi/');
  }
}

const releases = [
  {
    version: 'v1.1.8',
    current: true,
    date: 'November 2026',
    items: [
      { type: 'feature', text: 'Weekly Journal Recap: Review your last seven days and share a recap image.' },
      { type: 'fix', text: 'Practice saves keep drafts until storage confirms the write. Restore previews included histories, and reset waits for pending saves.' },
      { type: 'fix', text: 'Journal relocks when you leave it or restart the app.' },
      { type: 'fix', text: 'Android schedules daily reminders on the device. Browser reminders work across screens while Michi is open.' },
      { type: 'fix', text: 'Daily tracking follows your local date and includes Oubaitori.' },
      { type: 'fix', text: 'Text export includes Hansei and Oubaitori answers and shows the correct session durations.' },
      { type: 'fix', text: 'Ma saves each session once and supports keyboard activation for save, reset, and exit.' },
    ],
  },
  {
    version: 'v1.1.7',
    current: false,
    date: 'July 2026',
    items: [
      { type: 'feature', text: 'Oubaitori 桜梅桃李: Added the 9th Japanese philosophy practice — a journaling flow focused on releasing comparison' },
      { type: 'feature', text: 'Offline Voice Guide: Upgraded Ma meditation with high-quality, pre-recorded voice packs (Neutral, Deep, Serene, Warm) — fully offline and zero latency' },
      { type: 'feature', text: 'Ma Brief Start: Meditation preloads voice cues, then plays a singing bowl and pause to settle in before the timer begins' },
      { type: 'feature', text: 'Hold-to-Confirm Actions: Reset (2s) and Save (5s) buttons in Ma now feature a beautiful SVG ring fill animation to prevent accidental clicks' },
      { type: 'feature', text: 'Session Protection: Added a blurred exit confirmation modal when attempting to leave an active Ma session' },
      { type: 'feature', text: 'Smart Journal Filters: Filter bar now only shows practice types you actually have entries for' },
      { type: 'feature', text: 'Oubaitori Growth Breakdown: Oubaitori reflections tracked in practice breakdown, heatmap, and wellbeing score' },
      { type: 'fix', text: 'Tablet Layout: Fixed bottom spacing constraints and vertical centering issues across the Practice view' },
      { type: 'fix', text: 'Practice Animations: Fixed the stagger animation so the 9th practice (Oubaitori) cleanly fades in with the rest of the grid' },
      { type: 'fix', text: 'Rich Media Journaling: Wabi-sabi now supports photo attachments with polaroid-style image exports' },
      { type: 'fix', text: 'Advanced Growth Insights: Dual-line spline chart visualizes correlation between Meditation time and Wellbeing Score' },
    ],
  },
  {
    version: 'v1.1.6',
    current: false,
    date: 'July 2026',
    items: [
      { type: 'feature', text: 'True Night Reflection Mode: A deep, OLED-friendly dark palette perfect for late-night Hansei reflections' },
      { type: 'feature', text: 'Beautiful Export: You can now export your favorite Wabi-sabi and Ikigai reflections as stunning image cards perfect for saving or sharing' },
      { type: 'feature', text: 'Visual Growth: The Home screen now features a dynamic Digital Bonsai that physically grows and blooms as your streak increases' },
      { type: 'feature', text: 'Ambient Audio: Procedural Tibetan singing bowl rings on completing Ma, and calming forest wind fades in during Shinrin-yoku' },
      { type: 'feature', text: 'Daily Zen Proverbs: A new elegant widget on the Home view that greets you with a meaningful Japanese proverb every day' },
      { type: 'feature', text: 'Journal Organization: Rebuilt the Journal to group entries beautifully by Month and Year (e.g. "July 2026")' },
      { type: 'feature', text: 'Journal Pagination: Implemented an infinite-scroll style "Load More" pagination system to guarantee the app never lags with thousands of entries' },
      { type: 'feature', text: 'Practice Summaries: Added premium completion summary cards with "Write Another" flows for all practices' },
      { type: 'feature', text: 'Premium Loading: Replaced standard spinning circles with a beautifully centered, zen-pulsing "Michi" logo for initial app loads' },
      { type: 'feature', text: 'Settings UI: Added a new Appearance section and Feedback button in settings' },
      { type: 'fix', text: 'Data Export: Fixed backup JSON and Journal text exports on mobile devices using native file saving and sharing' },
      { type: 'fix', text: 'Image Export: Journal image cards now correctly save to device using native sharing on mobile' },
      { type: 'fix', text: 'Daily Zen: The proverb and practice progress now refresh dynamically without needing to restart the app' },
      { type: 'fix', text: 'PIN Screen: Adjusted back button positioning to correctly avoid modern mobile status bars (notches/punch-holes)' },
      { type: 'fix', text: 'FAB Default: Quick action button is now disabled by default for new installs for a cleaner UI' },
    ],
  },
  {
    version: 'v1.1.5',
    current: false,
    date: 'July 2026',
    items: [
      { type: 'feature', text: 'Activity Calendar Redesign: Dynamic scaling views from Week (mobile) to 12-month (Desktop L)' },
      { type: 'feature', text: 'Micro-interaction Polish: Added autofocus, auto-scroll, and seamless reset-to-new for a superior mobile typing experience' },
      { type: 'feature', text: 'Native Experience: Integrated Capacitor Splash Screen, Status Bar, Native Haptics, Keyboard, and Browser overlay plugins' },
      { type: 'fix', text: 'UI Cleanup: Removed hidden pull-to-refresh code and the broken "skip to main content" link that caused blank pages' },
      { type: 'fix', text: 'Web behaviors disabled: Prevented text selection and link popups so the app feels 100% native' },
      { type: 'fix', text: 'Hardware Back Button: Android back button now safely navigates back instead of exiting the app' },
      { type: 'fix', text: 'Settings UI: Fixed oversized buttons, added Discord community, and updated support links' },
    ],
  },
  {
    version: 'v1.1.4',
    current: false,
    date: 'July 2026',
    items: [
      { type: 'feature', text: 'Desktop & Tablet Layout: Fully redesigned responsive grid layout that gracefully expands to 1440px wide monitors' },
      { type: 'feature', text: 'Left Sidebar: Navigation transforms into a sleek, frosted-glass left sidebar on larger screens' },
      { type: 'feature', text: 'Responsive Dashboards: Practice and Growth dashboards now use 3 and 4 column grids on large displays' },
      { type: 'feature', text: 'Daily Reflections: Added 400 deep philosophical prompts across all 8 practices' },
      { type: 'feature', text: 'Quote Copy: Added a quick copy-to-clipboard button on all daily quotes' },
      { type: 'fix', text: 'Swipe Navigation: Blazing fast page transitions (0.15s) with overlapping grid animations to prevent layout collapse' },
      { type: 'fix', text: 'Level 501 Bug: Fixed a math glitch that incorrectly granted absolute enlightenment (Level 501) to users with 0 XP' },
      { type: 'fix', text: 'Fixed bottom spacing and sidebar cutoff glitches on desktop layout' },
      { type: 'fix', text: 'Journal UI cleanup on mobile by optimizing practice filters' },
    ],
  },
  {
    version: 'v1.0.3',
    current: false,
    date: 'July 2026',
    items: [
      { type: 'fix', text: 'Hardened data deletion: fully clears internal databases on reset' },
      { type: 'feature', text: 'Streamlined Android build with automated release signing' },
      { type: 'feature', text: 'Strict CI checks for merge markers and clean code' },
      { type: 'fix', text: 'Reduced package size by removing unused server dependencies' },
      { type: 'fix', text: 'Updated manifest to properly reflect eight concepts' },
      { type: 'feature', text: 'Security: Cryptographic hashing for PIN storage' },
      { type: 'fix', text: 'Removed auto-backup feature due to Android 11+ storage restrictions (manual export remains)' },
    ],
  },
  {
    version: 'v1.0.2',
    current: false,
    date: 'July 2026',
    items: [
      { type: 'feature', text: 'Complete Growth Page Overhaul with Zen XP Progression' },
      { type: 'feature', text: 'Activity Calendar Heatmap & Weekly Trend Comparison' },
      { type: 'feature', text: 'Silent Auto-Backup to phone storage (survives uninstalls!)' },
      { type: 'feature', text: 'Journal Insights (Naikan) completely redesigned' },
      { type: 'feature', text: 'PIN lock now only guards the Journal page — all other pages remain freely accessible' },
      { type: 'feature', text: 'PIN session clears automatically when leaving the Journal tab' },
      { type: 'feature', text: 'Full Change PIN flow: verify current PIN → enter new PIN → confirm new PIN' },
      { type: 'feature', text: 'Hardened data deletion — "Delete All Data" now requires PIN entry' },
      { type: 'feature', text: 'Added Native Android Capacitor notifications for reliable background delivery' },
      { type: 'feature', text: 'Added "Export Journal" to plain text (.txt) and included all practices' },
      { type: 'feature', text: 'Added "Haptic Feedback" toggle in General Settings' },
      { type: 'feature', text: 'Added "Journal Font Size" (Standard/Large) toggle in General Settings' },
      { type: 'fix', text: 'Timezone bug in the Activity Calendar resolved' },
      { type: 'fix', text: 'Bottom nav backdrop blur added so content scrolling behind it is properly frosted' },
      { type: 'fix', text: 'Content no longer hidden behind the bottom navigation bar on mobile' },
      { type: 'fix', text: 'Meditation timer circle no longer overflows on narrow phones' },
      { type: 'fix', text: 'Kaizen 7-day habit tracker no longer overflows on narrow screens' },
      { type: 'fix', text: 'Vue Transition warning in SettingsView fixed and modal animations added' },
      { type: 'fix', text: 'PinView template structure corrected' }
    ],
  },
  {
    version: 'v1.0.1',
    current: false,
    date: 'July 2026',
    items: [
      { type: 'feature', text: 'PIN lock — protect your journal with a 4-digit code' },
      { type: 'feature', text: 'Growth page with practice breakdown, heatmap, and progress bars' },
      { type: 'feature', text: 'Mood card on home page based on your activity' },
      { type: 'feature', text: 'Swipe navigation between main tabs' },
      { type: 'feature', text: 'Streak milestones (7, 30, 100 days) and daily reminders' },
      { type: 'fix', text: 'Page transition animations fixed' }
    ],
  },
  {
    version: 'v1.0.0',
    current: false,
    date: 'July 2026',
    items: [
      { type: 'feature', text: 'Initial release with 8 Japanese philosophy practices' },
      { type: 'feature', text: 'Journal with search and filters' },
      { type: 'feature', text: 'Daily progress tracking and streak counter' },
      { type: 'feature', text: 'Data export and import' },
    ],
  },
];

function togglePin() {
  if (pinEnabled.value) {
    // Require current PIN before disabling
    showDisablePinModal.value = true;
  } else {
    router.push('/pin');
  }
}

function executePinDisable() {
  showDisablePinModal.value = false;
  localStorage.removeItem('michi_pin');
  setJournalVerified(false);
  pinEnabled.value = false;
  currentPinValue.value = '';
}

function changePin() {
  // Route to pin page in change mode — it will ask for current PIN first
  router.push({ path: '/pin', query: { mode: 'change' } });
}
async function updateReminder(enabled, time) {
  if (updatingReminder.value) return;
  updatingReminder.value = true;
  try {
    if (!await setReminder(enabled, time)) {
      showToast('Allow notifications to turn on reminders.', 'warning');
    }
  } catch (error) {
    console.error('Could not update reminder', error);
    showToast('Could not update your daily reminder.', 'error');
  } finally {
    updatingReminder.value = false;
  }
}

async function updateReminderTime(event) {
  const input = event.target;
  await updateReminder(true, input.value);
  input.value = reminderTime.value;
}

onMounted(async () => {
  // readPinHash() also migrates legacy plaintext PINs to hashes
  currentPinValue.value = await readPinHash();
  pinEnabled.value = !!currentPinValue.value;
  pinReady.value = true;
  checkForUpdates();
});

function handleExportClick(type) {
  if (pinEnabled.value) {
    exportTypePending.value = type;
    showExportPinModal.value = true;
  } else {
    exportTypePending.value = type;
    executeExport();
  }
}

async function executeExport() {
  showExportPinModal.value = false;
  if (dataBusy.value) return;
  dataBusy.value = true;
  try {
    const data = await readBackup();
    const json = exportTypePending.value === 'json';
    const content = json ? JSON.stringify(data, null, 2) : formatJournalBackup(data);
    const name = json ? 'Backup' : 'Journal';
    const fileName = 'michi-' + name.toLowerCase() + '-' + getToday() + (json ? '.json' : '.txt');

    if (isNative) {
      const { uri } = await Filesystem.writeFile({
        path: fileName,
        data: content,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
      });
      await Share.share({ title: 'Export Michi ' + name, url: uri });
    } else {
      const blob = new Blob([content], { type: json ? 'application/json' : 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    showToast(name + ' exported successfully', 'success');
  } catch (error) {
    console.error('Export failed', error);
    showToast('Could not export your data.', 'error');
  } finally {
    dataBusy.value = false;
  }
}

async function importData(event) {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file || dataBusy.value) return;
  dataBusy.value = true;
  try {
    pendingBackup.value = parseBackup(await file.text());
    restoreDialog.value.showModal();
  } catch (error) {
    pendingBackup.value = null;
    showToast(error instanceof SyntaxError ? 'Invalid backup file.' : error.message, 'warning');
  } finally {
    dataBusy.value = false;
  }
}

async function executeImport() {
  if (!pendingBackup.value || dataBusy.value) return;
  const backup = pendingBackup.value;
  pendingBackup.value = null;
  restoreDialog.value.close();
  dataBusy.value = true;
  try {
    await restoreBackup(backup);
    showToast('Backup restored successfully', 'success');
  } catch (error) {
    console.error('Restore failed', error);
    showToast('Could not restore the backup.', 'error');
  } finally {
    dataBusy.value = false;
  }
}

async function executeReset() {
  showResetModal.value = false;
  if (dataBusy.value) return;
  dataBusy.value = true;
  try {
    await resetNotifications();
    await clearAllStorage([
      'michi_dark_mode',
      'michi_show_fab',
      'michi_haptics',
      'michi_voice_pack',
      'michi_pin',
      'michi_pin_verified',
      'michi_pin_attempts',
      'michi_pin_lockout_until',
      'michi_onboarded',
    ]);
    setJournalVerified(false);
    window.location.reload();
  } catch (error) {
    console.error('Reset failed', error);
    showToast('Could not finish deleting your data. Try again.', 'error');
    dataBusy.value = false;
  }
}
</script>
