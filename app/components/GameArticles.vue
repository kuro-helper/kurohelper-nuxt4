<template>
  <v-card tag="section" variant="outlined" class="rounded-xl">
    <v-card-text class="pa-6 pa-md-8">
      <div class="d-flex align-center ga-2 mb-4">
        <h2 class="text-h6 font-weight-bold">心得</h2>
        <v-chip v-if="status === 'success'" size="small" color="primary" variant="tonal">
          {{ articles.length }} 篇
        </v-chip>
      </div>

      <v-progress-linear v-if="pending" indeterminate color="primary" aria-label="載入心得" />
      <LoadErrorState v-else-if="error" message="無法載入心得" @retry="refresh()" />
      <p v-else-if="!articles.length" class="text-body-2 text-medium-emphasis">目前還沒有心得。</p>
      <template v-for="(item, index) in articles" v-else :key="item.userId">
        <v-divider v-if="index" class="my-4" />
        <NuxtLink
          :to="`/article/${item.userId}/${item.gameErogsId}`"
          class="article-link d-flex align-center ga-3"
        >
          <v-avatar size="40" color="surface-variant">
            <v-img v-if="item.user?.avatar" :src="item.user.avatar" alt="" cover />
            <v-icon v-else icon="mdi-account" />
          </v-avatar>
          <div class="flex-grow-1">
            <h3 class="text-subtitle-1 font-weight-bold text-primary">{{ item.title }}</h3>
            <div class="d-flex flex-wrap ga-2 text-caption text-medium-emphasis">
              <span>{{ item.user?.nickName || `使用者 #${item.userId}` }}</span>
              <time :datetime="item.updatedAt">更新於 {{ articleDate(item.updatedAt) }}</time>
            </div>
          </div>
          <v-icon icon="mdi-chevron-right" class="text-medium-emphasis" />
        </NuxtLink>
      </template>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import type { ArticleListResponse } from '~/types/article-api';
import { articleDate } from '~/utils/article';

const props = defineProps<{ gameErogsId: number }>();
const { data, status, pending, error, refresh } = useFetch<ArticleListResponse>('/api/article', {
  query: computed(() => ({ gameErogsId: props.gameErogsId })),
  getCachedData: () => undefined,
  retry: 0,
});
const articles = computed(() => data.value?.data ?? []);
</script>

<style scoped>
.article-link {
  color: inherit;
  text-decoration: none;
  overflow-wrap: anywhere;
}

.article-link:hover h3 {
  text-decoration: underline;
}
</style>
