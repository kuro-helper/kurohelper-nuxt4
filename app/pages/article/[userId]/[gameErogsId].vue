<template>
  <v-container max-width="860" class="py-8 px-4">
    <v-btn to="/article" variant="text" prepend-icon="mdi-arrow-left" class="mb-4">
      返回心得列表
    </v-btn>
    <v-progress-linear v-if="pending" indeterminate color="primary" aria-label="載入心得" />
    <LoadErrorState v-else-if="error" message="無法載入心得" @retry="refresh()" />
    <v-sheet v-else-if="!article" rounded="xl" border class="pa-8 text-center">
      找不到心得，或你沒有查看權限。
    </v-sheet>
    <v-card v-else tag="article" rounded="xl" class="article-detail pa-5 pa-sm-8">
      <NuxtLink :to="`/game/${article.gameErogsId}`" class="text-primary text-body-2">
        <v-icon icon="mdi-controller-classic-outline" size="18" class="me-1" />
        {{ article.gameErogs?.name || `遊戲 #${article.gameErogsId}` }}
      </NuxtLink>
      <h1 class="text-h5 text-sm-h4 font-weight-bold my-4">{{ article.title }}</h1>
      <div class="d-flex align-center flex-wrap ga-3">
        <NuxtLink :to="`/user/${article.userId}`" class="d-flex align-center ga-2 text-primary">
          <v-avatar size="32" color="surface-variant">
            <v-img v-if="article.user?.avatar" :src="article.user.avatar" alt="" cover />
            <v-icon v-else icon="mdi-account" />
          </v-avatar>
          {{ article.user?.nickName || `使用者 #${article.userId}` }}
        </NuxtLink>
        <time class="text-caption text-medium-emphasis" :datetime="article.createdAt">
          發布於 {{ articleDate(article.createdAt) }}
        </time>
        <time
          v-if="article.updatedAt !== article.createdAt"
          class="text-caption text-medium-emphasis"
          :datetime="article.updatedAt"
        >
          更新於 {{ articleDate(article.updatedAt) }}
        </time>
      </div>
      <v-divider class="my-6" />
      <MarkdownContent :source="article.content" class="article-content" />
    </v-card>
  </v-container>
</template>

<script setup lang="ts">
import type { ArticleListResponse } from '~/types/article-api';
import { articleDate, parseArticleParam } from '~/utils/article';

const { params } = useRoute();
const userId = parseArticleParam(params.userId);
const gameErogsId = parseArticleParam(params.gameErogsId);
if (!userId || !gameErogsId) throw createError({ statusCode: 404, fatal: true });

if (import.meta.server) useResponseHeader('Cache-Control').value = 'private, no-store';
const { user } = useAuth();
const { data, pending, error, refresh } = await useFetch<ArticleListResponse>('/api/article', {
  query: { userId, gameErogsId },
  watch: [() => user.value?.id],
  retry: 0,
});
const article = computed(() => data.value?.data[0]);
if (import.meta.server && !error.value && !article.value) setResponseStatus(404);

useSeoMeta({
  title: () => article.value?.title || '心得',
  ogType: 'article',
  robots: 'noindex, nofollow, noarchive',
});
</script>

<style scoped>
.article-detail {
  background: rgba(var(--v-theme-surface), 0.9);
  overflow-wrap: anywhere;
}

.article-detail a {
  text-decoration: none;
}

.article-detail a:hover {
  text-decoration: underline;
}

.article-content {
  overflow-x: auto;
}
</style>
