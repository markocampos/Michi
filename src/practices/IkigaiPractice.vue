<template>
  <div>
    <div class="text-center mb-8">
      <Icon icon="lucide:target" class="w-10 h-10 text-forest mx-auto mb-3" />
      <h1 class="text-2xl font-bold text-charcoal">Ikigai</h1>
      <p class="text-sm text-muted mt-1">生きがい - Your reason for being</p>
    </div>

    <DailyPrompt practiceId="ikigai" />

    <div v-if="!showSummary">
      <div class="mb-6">
        <div class="flex gap-2 mb-4">
          <div
            v-for="(p, i) in prompts"
            :key="i"
            class="h-1 flex-1 rounded-full transition-colors"
            :class="i <= currentStep ? 'bg-forest' : 'bg-gray-200'"
          />
        </div>
        <p class="text-xs text-muted text-center">Step {{ currentStep + 1 }} of {{ prompts.length }}</p>
      </div>

      <div class="glass rounded-2xl p-6 shadow-sm border border-gray-100/50 mb-6">
        <p class="text-xs text-forest font-medium mb-2">{{ prompts[currentStep].jp }}</p>
        <h2 class="text-xl font-semibold text-charcoal mb-2">{{ prompts[currentStep].title }}</h2>
        <p class="text-sm text-muted mb-4">{{ prompts[currentStep].subtitle }}</p>
        <label :for="`ikigai-step-${currentStep}`" class="sr-only">{{ prompts[currentStep].title }}</label>
        <textarea
          :disabled="saving"
          ref="inputRef"
          :id="`ikigai-step-${currentStep}`"
          v-model="answers[currentStep]"
          :placeholder="prompts[currentStep].placeholder"
          class="w-full h-32 p-4 border border-gray-200/50 bg-white/50 rounded-xl text-charcoal resize-none focus:outline-none focus:border-forest transition-colors"
        />
      </div>

      <div class="flex gap-3">
        <button
          v-if="currentStep > 0"
          @click="prevStep"
          :disabled="saving"
          aria-label="Go to previous step"
          class="flex-1 py-3 rounded-xl border border-gray-200 text-muted font-medium hover:bg-gray-50 transition-colors"
        >
          Previous
        </button>
        <button
          @click="nextStep"
          :disabled="saving"
          :aria-label="currentStep === prompts.length - 1 ? 'Complete reflection' : 'Go to next step'"
          class="flex-1 py-3 rounded-xl bg-forest text-white font-medium hover:bg-forest-dark transition-colors"
        >
          {{ currentStep === prompts.length - 1 ? 'Complete' : 'Next' }}
        </button>
      </div>
    </div>

    <div v-else class="text-center">
      <div class="glass rounded-2xl p-6 shadow-sm border border-gray-100/50 mb-6">
        <p class="text-sm text-forest font-medium mb-4">Your Ikigai Reflection</p>
        <div v-for="(answer, i) in answers" :key="i" class="mb-4 text-left">
          <p class="text-xs text-muted mb-1">{{ prompts[i].jp }} - {{ prompts[i].title }}</p>
          <p class="text-charcoal">{{ answer || '(not answered)' }}</p>
        </div>
      </div>
      <p class="text-sm text-muted italic">"Your ikigai is the intersection of what you love, what you're good at, what the world needs, and what you can be paid for."</p>
      
      <button
        @click="resetPractice"
        class="mt-6 px-6 py-2 rounded-xl border border-gray-200 text-muted font-medium hover:bg-gray-50 transition-colors"
      >
        Write Another
      </button>
    </div>


  </div>
</template>

<script setup>
import DailyPrompt from '../components/DailyPrompt.vue';
import { ref, reactive, onMounted, nextTick } from 'vue';
import { Icon } from '@iconify/vue';
import { ikigaiPrompts } from '../data/prompts.js';
import { usePracticeStorage } from '../composables/useStorage.js';
import { getToday } from '../utils/dates.js';
import { useToast } from '../composables/useToast.js';
import { triggerHaptic } from '../utils/haptics.js';

const prompts = ikigaiPrompts;
const { showToast } = useToast();
const currentStep = ref(0);
const answers = reactive(['', '', '', '']);
const showSummary = ref(false);
const { saving, save: savePractice } = usePracticeStorage('ikigai');
const inputRef = ref(null);

function focusAndScroll() {
  if (inputRef.value) {
    inputRef.value.focus();
    // Allow a small delay for the mobile keyboard to appear before scrolling
    setTimeout(() => {
      inputRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 300);
  }
}

onMounted(() => {
  focusAndScroll();
});

function nextStep() {
  if (currentStep.value < prompts.length - 1) {
    currentStep.value++;
    nextTick(() => {
      focusAndScroll();
    });
  } else {
    saveReflection();
  }
}

function prevStep() {
  if (currentStep.value > 0) {
    currentStep.value--;
    nextTick(() => {
      focusAndScroll();
    });
  }
}

async function saveReflection() {
  if (!await savePractice(draft => draft.reflections.unshift({
    id: Date.now(),
    date: getToday(),
    love: answers[0],
    goodAt: answers[1],
    worldNeeds: answers[2],
    paidFor: answers[3],
    insight: answers.filter(a => a).join(' | '),
  }))) return;
  showSummary.value = true;
  showToast('Ikigai reflection saved', 'success');
  triggerHaptic();
}

function resetPractice() {
  currentStep.value = 0;
  for (let i = 0; i < answers.length; i++) {
    answers[i] = '';
  }
  showSummary.value = false;
  nextTick(() => {
    focusAndScroll();
  });
}
</script>
