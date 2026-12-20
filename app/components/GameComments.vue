<template>
  <v-card tag="section" variant="outlined" class="rounded-xl">
    <v-card-text class="pa-6 pa-md-8">
      <div class="d-flex align-center ga-2 mb-4">
        <h2 class="text-h6 font-weight-bold">短評論</h2>
        <v-chip v-if="status === 'success'" size="small" color="primary" variant="tonal">
          {{ comments.length }} 則
        </v-chip>
      </div>

      <v-progress-linear v-if="pending" indeterminate color="primary" aria-label="載入短評論" />
      <LoadErrorState v-else-if="error" message="無法載入短評論" @retry="refresh()" />
      <p v-else-if="!comments.length" class="text-body-2 text-medium-emphasis">
        目前還沒有短評論。
      </p>
      <template v-for="(item, index) in comments" v-else :key="item.userId">
        <v-divider v-if="index" class="my-5" />
        <article class="d-flex align-start ga-3">
          <v-avatar size="40" color="surface-variant">
            <v-img v-if="item.user.avatar" :src="item.user.avatar" alt="" cover />
            <v-icon v-else icon="mdi-account" />
          </v-avatar>
          <div class="flex-grow-1 min-w-0 comment-body">
            <div class="d-flex align-center flex-wrap ga-2 mb-1">
              <NuxtLink :to="`/user/${item.userId}`" class="text-primary font-weight-bold">
                {{ item.user.nickName || `使用者 #${item.userId}` }}
              </NuxtLink>
              <GameRatingChip :rating="item.rating" />
              <time class="text-caption text-medium-emphasis" :datetime="item.updatedAt">
                更新於 {{ new Date(item.updatedAt).toLocaleString('zh-TW', dateOptions) }}
              </time>
            </div>
            <p class="text-body-1 comment-text">{{ item.comment }}</p>
          </div>
        </article>
      </template>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import type { GameCommentListResponse } from '~/types/comment-api';

const props = defineProps<{ gameErogsId: number }>();
const dateOptions: Intl.DateTimeFormatOptions = { dateStyle: 'short', timeStyle: 'short' };

const { data, status, pending, error, refresh } = useFetch<GameCommentListResponse>(
  '/api/comment',
  {
    query: computed(() => ({ gameErogsId: props.gameErogsId })),
    getCachedData: () => undefined,
    retry: 0,
  },
);
const comments = computed(() => data.value?.data ?? []);
</script>

<style scoped>
.comment-body {
  overflow-wrap: anywhere;
}

.comment-text {
  white-space: pre-wrap;
}
</style>
