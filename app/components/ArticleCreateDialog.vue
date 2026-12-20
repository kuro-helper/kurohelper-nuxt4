<template>
  <v-dialog
    v-model="open"
    max-width="720"
    scrollable
    :persistent="submitting"
    aria-labelledby="article-create-title"
    @after-leave="resetForm"
  >
    <template #activator="{ props }">
      <v-btn
        v-bind="props"
        color="primary"
        variant="flat"
        prepend-icon="mdi-plus"
        :disabled="!isLoggedIn"
      >
        {{ isLoggedIn ? '新增心得' : '登入後新增心得' }}
      </v-btn>
    </template>

    <v-card rounded="xl" variant="flat" color="surface">
      <v-card-title id="article-create-title" class="font-weight-bold pt-5 px-6">
        新增心得
      </v-card-title>
      <v-card-text>
        <form id="article-create-form" class="d-flex flex-column ga-4" @submit.prevent="submit">
          <v-autocomplete
            v-model="game"
            :items="items"
            :loading="loading"
            :disabled="submitting"
            label="遊戲"
            placeholder="輸入至少 2 個字搜尋遊戲"
            item-title="name"
            item-value="id"
            return-object
            clearable
            no-filter
            hint="每款遊戲只能發布一篇心得"
            persistent-hint
            no-data-text="請輸入至少 2 個字，或換個關鍵字搜尋"
            @update:search="search($event ?? '')"
          >
            <template #item="{ props, item }">
              <v-list-item
                v-bind="props"
                :subtitle="[`ID ${item.id}`, item.category].filter(Boolean).join(' · ')"
              />
            </template>
          </v-autocomplete>
          <v-text-field v-model="title" label="標題" hide-details="auto" :disabled="submitting" />
          <div>
            <div class="d-flex align-center justify-space-between mb-2">
              <span class="text-body-2 text-medium-emphasis">內文支援 Markdown</span>
              <v-btn
                type="button"
                size="small"
                variant="text"
                color="primary"
                :disabled="!content.trim()"
                :prepend-icon="preview ? 'mdi-pencil-outline' : 'mdi-eye-outline'"
                @click="preview = !preview"
              >
                {{ preview ? '繼續編輯' : '預覽' }}
              </v-btn>
            </div>
            <v-sheet v-if="preview" rounded="lg" border class="pa-4 overflow-x-auto">
              <MarkdownContent :source="content" />
            </v-sheet>
            <v-textarea
              v-else
              v-model="content"
              label="內文"
              rows="9"
              hide-details="auto"
              :disabled="submitting"
            />
          </div>
          <v-alert v-if="submitError" type="error" variant="tonal" density="compact">
            {{ submitError }}
          </v-alert>
        </form>
      </v-card-text>
      <v-card-actions class="px-6 pb-5">
        <v-spacer />
        <v-btn variant="text" :disabled="submitting" @click="open = false">取消</v-btn>
        <v-btn
          type="submit"
          form="article-create-form"
          color="primary"
          variant="flat"
          :disabled="!body || !isLoggedIn"
          :loading="submitting"
        >
          發布心得
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import type { ErogsGameAutocompleteItem } from '~/types/game-erogs-api';
import type { FetchErrorLike } from '~/types/user-api';
import { createArticleBody } from '~/utils/article';

const emit = defineEmits<{ created: [] }>();
const { isLoggedIn } = useAuth();
const { items, loading, search, reset } = useErogsGameAutocomplete();
const open = ref(false);
const game = ref<ErogsGameAutocompleteItem | null>(null);
const title = ref('');
const content = ref('');
const preview = ref(false);
const submitting = ref(false);
const submitError = ref('');
const body = computed(() => createArticleBody(game.value?.id, title.value, content.value));

watch(game, () => {
  submitError.value = '';
});

function resetForm() {
  reset();
  game.value = null;
  title.value = '';
  content.value = '';
  preview.value = false;
  submitError.value = '';
}

async function submit() {
  if (submitting.value || !isLoggedIn.value || !body.value) return;
  submitting.value = true;
  submitError.value = '';
  try {
    await $fetch('/api/article', { method: 'POST', body: body.value });
    open.value = false;
    emit('created');
  } catch (err) {
    const status = (err as FetchErrorLike).status;
    if (status === 409) submitError.value = '你已為此遊戲建立心得，請選擇其他遊戲。';
    else if (status === 401) submitError.value = '登入已過期，請重新登入後再試。';
    else if (status === 404) submitError.value = '找不到該遊戲，請重新選擇。';
    else submitError.value = '發布心得失敗，請稍後再試。';
  } finally {
    submitting.value = false;
  }
}
</script>
