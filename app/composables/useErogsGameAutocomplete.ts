import { onScopeDispose, ref } from 'vue';
import type {
  ErogsGameAutocompleteItem,
  ErogsGameAutocompleteResponse,
} from '~/types/game-erogs-api';

const DEFAULT_DEBOUNCE_MS = 250;

export function useErogsGameAutocomplete(debounceMs = DEFAULT_DEBOUNCE_MS) {
  const items = ref<ErogsGameAutocompleteItem[]>([]);
  const loading = ref(false);
  let timer: ReturnType<typeof setTimeout> | null = null;
  let request: AbortController | null = null;

  function reset() {
    if (timer) clearTimeout(timer);
    timer = null;
    request?.abort();
    request = null;
    items.value = [];
    loading.value = false;
  }

  function search(query: string) {
    reset();
    const q = query.trim();
    if (q.length < 2) return;

    timer = setTimeout(async () => {
      request = new AbortController();
      const { signal } = request;
      loading.value = true;
      const res = await $fetch<ErogsGameAutocompleteResponse>('/api/erogs/games/autocomplete', {
        query: { q },
        signal,
      }).catch(() => null);
      // 換關鍵字或清空欄位後，舊請求不可覆蓋新的搜尋狀態。
      if (signal.aborted) return;
      items.value = res?.data ?? [];
      loading.value = false;
      request = null;
    }, debounceMs);
  }

  onScopeDispose(reset);

  return { items, loading, search, reset };
}
