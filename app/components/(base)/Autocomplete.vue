<template>
  <v-autocomplete
    ref="field"
    v-model="game"
    class="game-autocomplete"
    :items="items"
    :loading="loading"
    :menu-props="{ width: menuWidth, maxWidth: menuWidth }"
    label="遊戲"
    placeholder="輸入至少 2 個字搜尋"
    no-data-text="請輸入至少 2 個字，或嘗試其他關鍵字"
    item-title="name"
    item-value="id"
    return-object
    no-filter
    clearable
    @update:menu="syncMenuWidth"
    @update:search="search($event ?? '')"
    @click:clear="game = null"
  >
    <template #item="{ props, item }">
      <v-list-item v-bind="props" role="option" :subtitle="`ID：${item.id}`">
        <template v-if="item.category" #append>
          <v-chip size="x-small" variant="tonal" :color="erogsGameCategoryChipColor(item.category)">
            {{ item.category }}
          </v-chip>
        </template>
      </v-list-item>
    </template>
    <template #selection="{ item }">
      <span class="text-truncate">{{ item.name }}</span>
      <v-chip
        v-if="item.category"
        size="x-small"
        variant="tonal"
        class="ms-2 flex-shrink-0"
        :color="erogsGameCategoryChipColor(item.category)"
      >
        {{ item.category }}
      </v-chip>
    </template>
  </v-autocomplete>
</template>

<script setup lang="ts">
import type { ErogsGameAutocompleteItem } from '~/types/game-erogs-api';
import { erogsGameCategoryChipColor } from '~/utils/erogsGameCategory';

const game = defineModel<ErogsGameAutocompleteItem | null>({ required: true });
const { items, loading, search } = useErogsGameAutocomplete();
const field = ref<{ $el: HTMLElement } | null>(null);
const menuWidth = ref<number>();

function syncMenuWidth(open: boolean) {
  if (!open) return;
  const width = field.value?.$el.querySelector<HTMLElement>('.v-field')?.offsetWidth;
  if (width) menuWidth.value = width;
}
</script>

<style scoped>
.game-autocomplete :deep(.v-field__input) {
  flex-wrap: nowrap;
  overflow: hidden;
}

.game-autocomplete :deep(.v-autocomplete__selection) {
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
}
</style>
