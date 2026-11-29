<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import '../styles/ai-theme.css';

const PLACEHOLDER = 'https://primefaces.org/cdn/primevue/images/usercard.png';

const props = defineProps({
  suggestion: { type: Object, required: true }
});

const router = useRouter();

const duration = computed(() => {
  const minutes = Number(props.suggestion.timeDuration) || 0;
  if (minutes <= 0) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m > 0 ? `${h} h ${m} min` : `${h} h`;
});

function open() {
  router.push({ name: 'activity-detail', params: { id: props.suggestion.publicationId } });
}
</script>

<template>
  <article class="ai-card" data-test="ai-suggestion">
    <div class="ai-card-media">
      <img :src="suggestion.image || PLACEHOLDER" :alt="suggestion.nameActivity" loading="lazy" decoding="async" />
      <span v-if="suggestion.averageRating" class="ai-card-rating">
        <i class="pi pi-star-fill" aria-hidden="true"></i>
        <span class="ai-sr-only">Calificación </span>{{ suggestion.averageRating }}
      </span>
    </div>
    <div class="ai-card-body">
      <h4>{{ suggestion.nameActivity }}</h4>
      <ul class="ai-card-meta">
        <li v-if="suggestion.cost !== null && suggestion.cost !== undefined">S/ {{ suggestion.cost }}</li>
        <li v-if="duration"><i class="pi pi-clock" aria-hidden="true"></i> {{ duration }}</li>
        <li v-if="suggestion.cantPeople"><i class="pi pi-users" aria-hidden="true"></i> {{ suggestion.cantPeople }}</li>
      </ul>
      <p v-if="suggestion.reason" class="ai-card-reason" data-test="ai-reason">
        <i class="pi pi-sparkles" aria-hidden="true"></i>
        <span>{{ suggestion.reason }}</span>
      </p>
      <button type="button" class="ai-btn ai-btn--sm ai-card-btn" data-test="ai-open" @click="open">
        Ver detalle
        <i class="pi pi-arrow-right" aria-hidden="true"></i>
      </button>
    </div>
  </article>
</template>

<style scoped>
.ai-card {
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 16px;
  overflow: hidden;
  color: var(--ai-ink);
  box-shadow:
    0 1px 2px rgb(21 15 46 / 0.08),
    0 10px 24px -14px rgb(21 15 46 / 0.45);
  transition:
    translate 250ms var(--ai-ease),
    box-shadow 250ms ease-out;
}

.ai-card:hover,
.ai-card:focus-within {
  box-shadow:
    0 1px 2px rgb(21 15 46 / 0.08),
    0 18px 34px -14px rgb(91 61 245 / 0.6);
}

.ai-card-media {
  position: relative;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: var(--ai-tint);
}

.ai-card-media img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: scale 500ms var(--ai-ease);
}

@media (prefers-reduced-motion: no-preference) {
  .ai-card:hover,
  .ai-card:focus-within {
    translate: 0 -5px;
  }

  .ai-card:hover .ai-card-media img,
  .ai-card:focus-within .ai-card-media img {
    scale: 1.06;
  }

  .ai-card:hover .ai-card-btn .pi,
  .ai-card:focus-within .ai-card-btn .pi {
    translate: 4px 0;
  }
}

.ai-card-rating {
  position: absolute;
  top: 10px;
  right: 10px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 9px;
  border-radius: 999px;
  background: rgb(21 15 46 / 0.78);
  color: #fff;
  font-size: 0.82rem;
  font-weight: 700;
}

.ai-card-rating .pi {
  color: var(--ai-amber);
  font-size: 0.75rem;
}

.ai-card-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px 16px 16px;
  flex: 1;
}

.ai-card-body h4 {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 800;
  line-height: 1.25;
  color: var(--ai-ink);
  text-wrap: balance;
}

.ai-card-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  list-style: none;
  padding: 0;
  margin: 0;
}

.ai-card-meta li {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.82rem;
  font-weight: 600;
  background: var(--ai-tint);
  color: var(--ai-ink);
  border-radius: 20px;
  padding: 3px 10px;
}

.ai-card-meta .pi {
  font-size: 0.75rem;
}

.ai-card-reason {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 0;
  padding: 8px 10px;
  border-inline-start: 3px solid var(--ai-violet);
  border-radius: 4px 10px 10px 4px;
  background: linear-gradient(90deg, var(--ai-tint), transparent);
  font-size: 0.9rem;
  color: var(--ai-ink-soft);
  line-height: 1.4;
  flex: 1;
}

.ai-card-reason .pi {
  margin-top: 3px;
  color: var(--ai-violet);
  font-size: 0.8rem;
}

.ai-card-btn {
  align-self: flex-start;
}

.ai-card-btn .pi {
  font-size: 0.8rem;
  transition: translate 200ms ease-out;
}
</style>
