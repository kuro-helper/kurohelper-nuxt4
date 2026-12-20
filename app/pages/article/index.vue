<template>
  <v-container max-width="960" class="py-8 px-4">
    <div class="d-flex align-center justify-space-between ga-2 mb-6">
      <div class="d-flex align-center flex-wrap ga-2">
        <h1 class="text-h5 font-weight-bold">心得</h1>
        <v-chip v-if="status === 'success'" size="small" color="primary" variant="tonal">
          {{ articles.length }} 篇
        </v-chip>
      </div>
      <ArticleCreateDialog @created="onCreated" />
    </div>

    <v-progress-linear v-if="pending" indeterminate color="primary" aria-label="載入心得" />
    <LoadErrorState v-else-if="error" message="無法載入心得列表" @retry="refresh()" />
    <v-sheet v-else-if="!articles.length" rounded="xl" border class="pa-8 text-center">
      <v-icon icon="mdi-text-box-outline" color="primary" size="40" class="mb-3" />
      <p class="text-body-1">目前還沒有心得</p>
    </v-sheet>
    <div v-else class="d-flex flex-column ga-3">
      <v-card
        v-for="item in articles"
        :key="`${item.userId}/${item.gameErogsId}`"
        :to="`/article/${item.userId}/${item.gameErogsId}`"
        rounded="xl"
        class="article-row d-flex align-center ga-3 ga-sm-5 pa-4 pa-sm-5"
      >
        <div class="article-cover rounded-lg">
          <v-img
            v-if="item.gameErogs?.image"
            :src="item.gameErogs.image"
            alt=""
            cover
            height="100%"
          >
            <template #error><v-icon icon="mdi-controller-classic-outline" /></template>
          </v-img>
          <v-icon v-else icon="mdi-controller-classic-outline" size="30" color="primary" />
        </div>
        <div class="article-summary flex-grow-1">
          <p class="text-body-2 text-primary text-truncate">
            {{ item.gameErogs?.name || `遊戲 #${item.gameErogsId}` }}
          </p>
          <h2 class="text-h6 font-weight-bold my-1">{{ item.title }}</h2>
          <div class="d-flex align-center flex-wrap ga-2 text-caption text-medium-emphasis">
            <v-avatar size="22" color="surface-variant">
              <v-img v-if="item.user?.avatar" :src="item.user.avatar" alt="" cover />
              <v-icon v-else icon="mdi-account" size="16" />
            </v-avatar>
            <span>{{ item.user?.nickName || `使用者 #${item.userId}` }}</span>
            <time :datetime="item.updatedAt">· {{ articleDate(item.updatedAt) }}</time>
          </div>
        </div>
        <v-icon class="d-none d-sm-flex text-medium-emphasis" icon="mdi-chevron-right" />
      </v-card>
    </div>

    <v-snackbar v-model="published" color="success" :timeout="2500">心得已發布</v-snackbar>
  </v-container>
</template>

<script setup lang="ts">
import type { ArticleListResponse } from '~/types/article-api';
import { articleDate } from '~/utils/article';

useSeoMeta({ title: '心得', robots: 'noindex, nofollow, noarchive' });
if (import.meta.server) useResponseHeader('Cache-Control').value = 'private, no-store';

const { user } = useAuth();
const { data, status, pending, error, refresh } = await useFetch<ArticleListResponse>(
  '/api/article',
  {
    watch: [() => user.value?.id],
    retry: 0,
  },
);
const articles = computed(() => data.value?.data ?? []);
const published = ref(false);

function onCreated() {
  published.value = true;
  refresh();
}
</script>

<style scoped>
.article-row {
  background: rgba(var(--v-theme-surface), 0.72);
  overflow-wrap: anywhere;
}

.article-summary {
  min-width: 0;
}

.article-cover {
  display: grid;
  place-items: center;
  overflow: hidden;
  flex: none;
  width: clamp(64px, 12vw, 108px);
  aspect-ratio: 1;
  background: rgb(var(--v-theme-surface-variant));
}

.article-cover .v-img {
  width: 100%;
}
</style>
