<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';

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
    <img :src="suggestion.image || PLACEHOLDER" :alt="suggestion.nameActivity" loading="lazy" />
    <div class="ai-card-body">
      <h4>{{ suggestion.nameActivity }}</h4>
      <ul class="ai-card-meta">
        <li v-if="suggestion.cost !== null && suggestion.cost !== undefined">S/ {{ suggestion.cost }}</li>
        <li v-if="duration"><i class="pi pi-clock" aria-hidden="true"></i> {{ duration }}</li>
        <li v-if="suggestion.averageRating"><i class="pi pi-star-fill" aria-hidden="true"></i> {{ suggestion.averageRating }}</li>
      </ul>
      <p v-if="suggestion.reason" class="ai-card-reason" data-test="ai-reason">
        <i class="pi pi-sparkles" aria-hidden="true"></i> {{ suggestion.reason }}
      </p>
      <button type="button" class="ai-card-btn" data-test="ai-open" @click="open">Ver detalle</button>
    </div>
  </article>
</template>

<style scoped>
.ai-card {
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid rgba(118, 85, 50, 0.15);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(118, 85, 50, 0.08);
  transition: transform 0.25s ease, box-shadow 0.25s ease;
}

.ai-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 10px 20px rgba(118, 85, 50, 0.15);
}

.ai-card img {
  width: 100%;
  height: 140px;
  object-fit: cover;
}

.ai-card-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px;
  flex: 1;
}

.ai-card-body h4 {
  margin: 0;
  font-size: 1.05rem;
  color: var(--text-dark);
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
  font-size: 0.82rem;
  background: var(--primary-lighter);
  color: var(--primary-color);
  border-radius: 20px;
  padding: 3px 10px;
}

.ai-card-reason {
  margin: 0;
  font-size: 0.9rem;
  color: var(--text-light);
  line-height: 1.4;
  flex: 1;
}

.ai-card-reason .pi {
  color: var(--primary-light);
  font-size: 0.8rem;
}

.ai-card-btn {
  align-self: flex-start;
  background: var(--primary-color);
  color: #fff;
  border: none;
  border-radius: 20px;
  padding: 7px 16px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s ease;
}

.ai-card-btn:hover {
  background: var(--primary-light);
}
</style>
