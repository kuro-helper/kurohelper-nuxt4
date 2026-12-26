<template>
  <v-sheet
    tag="section"
    rounded="xl"
    border
    color="surface-variant"
    class="plan-chart pa-3 pa-sm-5"
  >
    <v-toolbar color="transparent" flat class="plan-toolbar mb-4">
      <h2 class="text-subtitle-2">遊戲月排程</h2>
      <div class="plan-month d-flex align-center justify-center ga-1">
        <v-btn
          icon="mdi-chevron-left"
          variant="tonal"
          size="small"
          aria-label="排程上一個月"
          :disabled="month === '0001-01'"
          @click="month = shiftPlanMonth(month, -1)"
        />
        <v-menu
          v-model="monthMenu"
          :close-on-content-click="false"
          location="bottom center"
          @update:model-value="pickerYear = Number(month.slice(0, 4))"
        >
          <template #activator="{ props: menuProps }">
            <v-btn
              v-bind="menuProps"
              prepend-icon="mdi-calendar-month-outline"
              :aria-label="`選擇排程年月，目前為 ${month}`"
            >
              {{ month.slice(0, 4) }} 年 {{ month.slice(5) }} 月
            </v-btn>
          </template>
          <v-card width="300" class="pa-3" color="surface" variant="elevated">
            <v-number-input
              v-model="pickerYear"
              label="年份"
              :min="1"
              :max="9999"
              control-variant="split"
              density="compact"
              hide-details
            />
            <v-date-picker-months
              class="plan-months"
              :year="pickerYear ?? undefined"
              :model-value="Number(month.slice(5)) - 1"
              :allowed-months="pickerYear ? undefined : []"
              :columns="3"
              height="210"
              color="primary"
              @update:model-value="selectMonth"
              @escape="monthMenu = false"
            >
              <template #month="{ props: button, i }">
                <v-btn v-bind="button" :text="`${i + 1} 月`" :aria-label="`${i + 1} 月`" />
              </template>
            </v-date-picker-months>
          </v-card>
        </v-menu>
        <v-btn
          icon="mdi-chevron-right"
          variant="tonal"
          size="small"
          aria-label="排程下一個月"
          :disabled="month === '9999-12'"
          @click="month = shiftPlanMonth(month, 1)"
        />
      </div>
      <div v-if="canEdit" class="plan-actions d-flex justify-end flex-wrap ga-2">
        <v-btn v-if="editing" size="small" :disabled="saving" @click="cancel">取消</v-btn>
        <v-btn
          v-if="editing"
          text="儲存並上鎖"
          size="small"
          color="primary"
          variant="flat"
          prepend-icon="mdi-lock"
          :loading="saving"
          :disabled="!canSave"
          @click="requestSave"
        />
        <v-btn
          v-else
          text="解鎖"
          size="small"
          color="primary"
          variant="tonal"
          prepend-icon="mdi-lock"
          :disabled="!canUnlock"
          @click="unlock"
        />
      </div>
    </v-toolbar>

    <v-dialog :model-value="!!pendingSave" max-width="400" @update:model-value="pendingSave = null">
      <v-card v-if="pendingSave" title="確認儲存並上鎖" color="surface" variant="elevated">
        <v-card-text>
          <p class="mb-3">本次將儲存所有月份的變更，共 {{ pendingSave.body.plans.length }} 筆。</p>
          <div class="d-flex flex-wrap ga-3">
            <span>新增 {{ pendingSave.counts.create }} 筆</span>
            <span>更新 {{ pendingSave.counts.update }} 筆</span>
            <span :class="{ 'text-error': pendingSave.counts.delete }">
              刪除 {{ pendingSave.counts.delete }} 筆
            </span>
          </div>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="pendingSave = null">返回編輯</v-btn>
          <v-btn color="primary" variant="flat" @click="save">確認儲存</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
    <LoadErrorState
      v-if="status === 'error'"
      :message="loadErrorMessage"
      :detail="awaitingReload || checkingSave ? '重試只會重新讀取排程。' : undefined"
      @retry="reloadPlans"
    />
    <v-progress-linear
      v-else-if="status !== 'success'"
      indeterminate
      color="primary"
      aria-label="載入遊戲排程"
    />
    <template v-else>
      <div v-if="editing" class="mb-4">
        <v-alert v-if="saveError" type="error" density="compact" variant="tonal" class="mb-3">
          {{ saveError }}
          <v-btn v-if="checkingSave" size="small" variant="text" @click="reloadPlans"
            >重新核對</v-btn
          >
        </v-alert>
        <div class="d-flex flex-wrap align-center ga-2">
          <Autocomplete
            v-model="selectedGame"
            class="plan-search"
            :disabled="!canModify"
            label="搜尋遊戲"
            density="compact"
            hide-details
          />
          <v-btn
            text="新增遊戲"
            color="primary"
            variant="tonal"
            prepend-icon="mdi-plus"
            :disabled="!canModify || !selectedGame"
            @click="addGame"
          />
        </div>
        <v-alert
          density="compact"
          variant="tonal"
          :color="drag ? 'primary' : 'info'"
          :icon="drag?.mode === 'sort' ? 'mdi-sort' : 'mdi-gesture-tap-hold'"
          class="text-body-2 mt-3"
          role="status"
        >
          <div class="plan-feedback">
            <span :class="{ 'opacity-0': showPreview }" :aria-hidden="showPreview">
              點選或拖曳空白列安排日期。拖長條中央平移、拖兩端改期，拖左側 ⠿
              排序。點遊戲名稱可編輯日期和備註。
            </span>
            <strong v-if="drag?.mode === 'sort'"> 移動到本月第 {{ drag.current + 1 }} 列 </strong>
            <strong v-if="preview">
              {{ preview.plannedStartDate }} 至 {{ preview.plannedEndDate }}（共
              {{ preview.totalDays }} 天）
            </strong>
          </div>
        </v-alert>
        <div v-if="additions.length" class="d-flex align-center flex-wrap ga-2 mt-3">
          <span class="text-caption">新增草稿</span>
          <v-chip
            v-for="game in additions"
            :key="game.id"
            size="small"
            closable
            :disabled="!canModify"
            :color="game.plannedStartDate ? 'primary' : 'warning'"
            :close-label="`移除 ${game.name}`"
            @click:close="removeGame(game.id)"
          >
            <span class="text-truncate">{{ game.name }}</span>
            <span class="ml-2">{{ game.plannedStartDate ?? '待安排' }}</span>
          </v-chip>
        </div>
        <p class="text-caption text-medium-emphasis mt-2">
          <span v-if="incompleteCount">還有 {{ incompleteCount }} 筆新增遊戲需補日期或移除。</span>
          切月會保留草稿，儲存時會套用所有月份的變更。取消或離開頁面會清除草稿。
        </p>
      </div>

      <v-sheet
        rounded="lg"
        border
        color="surface"
        class="overflow-x-auto"
        @pointercancel="stopDrag"
        @touchcancel="stopDrag"
      >
        <VChart
          ref="planChart"
          :option="chartOption"
          :style="chartStyle"
          autoresize
          @zr:mousedown="startDrag"
          @zr:mousemove="moveDrag"
          @zr:mouseup="finishDrag"
          @zr:globalout="stopDrag"
        />
        <p
          v-if="!rows.length"
          role="status"
          class="text-body-2 text-medium-emphasis text-center pb-5"
        >
          {{ month }} 尚無排程
        </p>
        <ul v-else class="plan-access">
          <li v-for="row in rows" :key="row.id">
            <v-btn
              v-if="editing"
              :text="row.name"
              :disabled="!canModify"
              @click="openEditor(row.id)"
            />
            <template v-else>{{ row.name }}</template>
            {{ row.dates }}
            <span v-if="row.span">共 {{ row.span.totalDays }} 天</span>
            <span v-if="row.note">備註：{{ row.note }}</span>
          </li>
        </ul>
      </v-sheet>
      <v-dialog :model-value="!!editor" max-width="440" @update:model-value="editor = null">
        <v-card v-if="editor" title="調整排程" class="pa-2" color="surface" variant="elevated">
          <v-card-text>
            <p class="text-body-1 mb-5 text-break">{{ editor.plan.name }}</p>
            <v-date-input
              v-model="editor.start"
              label="開始日期"
              prepend-icon=""
              class="mb-4"
              hide-details="auto"
            />
            <v-date-input
              v-model="editor.end"
              label="結束日期"
              prepend-icon=""
              :error-messages="editedDates.error"
              hide-details="auto"
            />
            <v-textarea
              v-model="editor.note"
              class="mt-4"
              label="備註（選填）"
              hint="可查看排程的人也能看到備註。"
              persistent-hint
              rows="3"
              clearable
              :counter="NOTE_LIMIT"
              :counter-value="noteLength"
              persistent-counter
              :error-messages="noteError"
            />
          </v-card-text>
          <v-card-actions>
            <v-btn color="error" @click="removeGame(editor.plan.id)">移除排程</v-btn>
            <v-spacer />
            <v-btn @click="editor = null">取消</v-btn>
            <v-btn
              color="primary"
              variant="flat"
              :disabled="!editedDates.range || !!noteError"
              @click="applyEdit"
            >
              套用
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>
    </template>
  </v-sheet>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, getCurrentScope, ref, shallowRef, watch } from 'vue';
import { format, isValid, parseISO } from 'date-fns';
import type { CustomSeriesRenderItem, EChartsOption } from 'echarts';
import type { ElementEvent } from 'echarts/core';
import type { Exposed as ChartInstance } from 'vue-echarts';
import type { ErogsGameAutocompleteItem } from '~/types/game-erogs-api';
import type { ApiResponse, FetchErrorLike } from '~/types/user-api';
import type {
  ApplyUserGamePlansBody,
  ApplyUserGamePlansDto,
  GetUserGamePlansDto,
  UserGamePlanChange,
} from '~/types/user-game-plan-api';
import { useChartTheme } from '~/composables/useChartTheme';
import { hexToRgba } from '~/utils/chartColor';
import { formatUserGameDate } from '~/utils/userGameDate';
import {
  adjustPlanRange,
  buildPlanChanges,
  countPlanChanges,
  drawPlanRange,
  getPlanMonth,
  getPlanSpan,
  matchesPlanResults,
  matchesPlanSnapshot,
  movePlanRow,
  plansForMonth,
  reorderVisiblePlans,
  shiftPlanMonth,
} from '~/utils/userGamePlan';

const VChart = defineAsyncComponent(() => import('vue-echarts'));
const props = defineProps<{ userId: number; canEdit: boolean }>();
const scope = getCurrentScope();
const { textColor, chartColors, surfaceColor, tooltipBackgroundColor, tooltipBorderColor } =
  useChartTheme();
const plansUrl = `/api/user/${props.userId}/plans`;
const { data, status, refresh } = useFetch<ApiResponse<GetUserGamePlansDto>>(plansUrl, {
  key: `user-plans-${props.userId}-${props.canEdit ? 'owner' : 'public'}`,
  server: false,
  getCachedData: () => undefined,
  retry: 0,
});

const month = ref(format(new Date(), 'yyyy-MM'));
const period = computed(() => getPlanMonth(month.value));
const monthMenu = ref(false);
const pickerYear = ref<number | null>(null);

function selectMonth(index: number) {
  const year = pickerYear.value;
  if (!year || year < 1 || year > 9999) return;
  month.value = `${String(year).padStart(4, '0')}-${String(index + 1).padStart(2, '0')}`;
  monthMenu.value = false;
}

type Plan = Omit<UserGamePlanChange, 'mode'> & { name: string };
const saved = computed<Plan[]>(() =>
  (data.value?.data?.plans ?? []).map((plan) => ({
    ...plan,
    name: plan.gameErogs?.name?.trim() || `Erogs #${plan.gameErogsId}`,
  })),
);
const draft = ref<Plan[] | null>(null);
const editing = computed(() => props.canEdit && draft.value !== null);
const saving = ref(false);
const saveError = ref('');
const awaitingReload = ref(false);
const checkingSave = ref(false);
const pendingSave = shallowRef<{
  body: ApplyUserGamePlansBody;
  counts: ReturnType<typeof countPlanChanges>;
} | null>(null);
const loadErrorMessage = computed(() => {
  if (checkingSave.value) return '尚無法確認儲存結果，草稿已保留';
  return awaitingReload.value ? '排程已儲存，但無法載入最新資料' : '無法載入遊戲排程';
});
const canUnlock = computed(
  () => props.canEdit && !editing.value && !awaitingReload.value && status.value === 'success',
);
const canModify = computed(
  () =>
    editing.value &&
    !saving.value &&
    !pendingSave.value &&
    !checkingSave.value &&
    status.value === 'success',
);
const additions = computed(() => draft.value?.filter((plan) => plan.id < 0) ?? []);
const incompleteCount = computed(
  () => additions.value.filter((plan) => !plan.plannedStartDate || !plan.plannedEndDate).length,
);
const canSave = computed(
  () => canModify.value && !incompleteCount.value && !drag.value && !editor.value,
);
const selectedGame = ref<ErogsGameAutocompleteItem | null>(null);
let original: Plan[] = [];
let nextDraftId = -1;

function unlock() {
  if (!canUnlock.value) return;
  // 固定解鎖當下的清單，避免背景重讀的新增列被誤判為刪除。
  original = saved.value;
  draft.value = original.map((plan) => ({ ...plan }));
}

function addGame() {
  const game = selectedGame.value;
  if (!game || !canModify.value || !draft.value) return;
  draft.value.push({
    id: nextDraftId--,
    gameErogsId: game.id,
    name: game.name,
    plannedStartDate: null,
    plannedEndDate: null,
    sortOrder: (draft.value.at(-1)?.sortOrder ?? -1) + 1,
    note: '',
  });
  selectedGame.value = null;
}

function removeGame(id: number) {
  if (!canModify.value || !draft.value) return;
  stopDrag();
  draft.value = draft.value.filter((plan) => plan.id !== id);
  editor.value = null;
}

function cancel() {
  if (saving.value) return;
  original = [];
  pendingSave.value = null;
  checkingSave.value = false;
  saveError.value = '';
  stopDrag();
  editor.value = null;
  draft.value = null;
  selectedGame.value = null;
}

async function reloadPlans() {
  await refresh();
  if (!scope?.active || status.value !== 'success') return;
  awaitingReload.value = false;
  if (!checkingSave.value || !draft.value) return;

  // 斷線可能發生在寫入之後。只重新讀取，核對成功前不允許再送出。
  const latest = data.value?.data;
  if (latest?.userId === props.userId && Array.isArray(latest.plans)) {
    if (matchesPlanSnapshot(draft.value, latest.plans, original)) return cancel();
    if (matchesPlanSnapshot(original, latest.plans, original)) {
      checkingSave.value = false;
      saveError.value = '伺服器資料仍與編輯前相同，草稿已保留。請確認後再儲存。';
      return;
    }
  }
  saveError.value = '伺服器資料與草稿不一致，已暫停儲存。請重新核對，或取消編輯以查看最新資料。';
}

function requestSave() {
  if (!canSave.value || !draft.value) return;
  const body = buildPlanChanges(original, draft.value);
  if (!body.plans.length) return cancel();
  pendingSave.value = { body, counts: countPlanChanges(body.plans) };
}

async function save() {
  if (!pendingSave.value || !editing.value || saving.value) return;
  const { body } = pendingSave.value;
  pendingSave.value = null;
  saving.value = true;
  saveError.value = '';
  try {
    const response = await $fetch<ApiResponse<ApplyUserGamePlansDto>>(plansUrl, {
      method: 'POST',
      body,
      retry: 0,
    });
    checkingSave.value = !matchesPlanResults(body.plans, response?.data?.results);
  } catch (err) {
    const failure = err as FetchErrorLike;
    const code = failure.status ?? failure.statusCode;
    if (code === 401 || code === 403 || code === 400 || code === 404) {
      saveError.value =
        code === 401 || code === 403
          ? '無法儲存，請確認已登入本人的帳號。草稿已保留。'
          : '無法儲存排程，草稿已保留。請檢查資料後再試。';
      return;
    }
    checkingSave.value = true;
  } finally {
    saving.value = false;
  }

  if (!scope?.active) return;
  if (!checkingSave.value) {
    awaitingReload.value = true;
    cancel();
  }
  await reloadPlans();
}

const NOTE_LIMIT = 500;
const editor = ref<{ plan: Plan; start: Date | null; end: Date | null; note: string } | null>(null);

function openEditor(id: number) {
  const plan = draft.value?.find((item) => item.id === id);
  if (!canModify.value || !plan) return;
  editor.value = {
    plan,
    start: plan.plannedStartDate ? parseISO(plan.plannedStartDate) : null,
    end: plan.plannedEndDate ? parseISO(plan.plannedEndDate) : null,
    note: plan.note,
  };
}

// 與後端 utf8.RuneCountInString 一樣，按 Unicode 碼點計數。
function noteLength(note: string) {
  return Array.from(note).length;
}

const noteError = computed(() =>
  noteLength(editor.value?.note ?? '') > NOTE_LIMIT ? `備註最多 ${NOTE_LIMIT} 個字元` : '',
);

function validDate(date: Date) {
  return isValid(date) && date.getFullYear() >= 1 && date.getFullYear() <= 9999;
}

const editedDates = computed(() => {
  if (!editor.value) return { error: '' };
  const { start, end, plan } = editor.value;
  if ((start && !validDate(start)) || (end && !validDate(end))) return { error: '請輸入有效日期' };
  if (start && end && start > end) return { error: '結束日期不得早於開始日期' };
  const plannedStartDate = start ? format(start, 'yyyy-MM-dd') : null;
  const plannedEndDate = end ? format(end, 'yyyy-MM-dd') : null;
  // 待安排列可單獨修改備註，改期時才要求補齊兩端。
  const changed =
    plannedStartDate !== plan.plannedStartDate || plannedEndDate !== plan.plannedEndDate;
  if (changed && (!start || !end)) return { error: '請補齊開始和結束日期' };
  return { range: { plannedStartDate, plannedEndDate } };
});

function applyEdit() {
  const { range } = editedDates.value;
  if (!canModify.value || !editor.value || !range || noteError.value) return;
  Object.assign(editor.value.plan, range, { note: editor.value.note });
  editor.value = null;
}

const planChart = shallowRef<ChartInstance | null>(null);
const gridLeft = 190;
const gripWidth = 34;
const cursor = {
  draw: 'crosshair',
  move: 'move',
  start: 'ew-resize',
  end: 'ew-resize',
  sort: 'grab',
  edit: 'pointer',
};

type Gesture = {
  mode: keyof typeof cursor;
  plan: Plan;
  row: number;
  anchor: number;
  current: number;
  x: number;
  y: number;
};
const drag = ref<Gesture | null>(null);
const visible = computed(() =>
  plansForMonth(draft.value ?? saved.value, period.value, editing.value),
);

const preview = computed(() => {
  if (!drag.value) return null;
  const { mode, plan, anchor, current } = drag.value;
  if (mode === 'sort' || mode === 'edit') return null;
  if (mode === 'draw') return drawPlanRange(period.value, anchor, current);
  return adjustPlanRange(plan, mode, current - anchor);
});
const showPreview = computed(() => drag.value?.mode === 'sort' || !!preview.value);

function toRow(plan: Plan) {
  const { plannedStartDate: start, plannedEndDate: end } = plan;
  return {
    id: plan.id,
    name: plan.name,
    note: plan.note.trim() ? plan.note : '',
    span: getPlanSpan(plan, period.value),
    dates: start && end ? `${formatUserGameDate(start)} – ${formatUserGameDate(end)}` : '待安排',
  };
}

// 拖曳只預覽本月的列，放開後才套用到整份草稿。
const monthRows = computed(() => visible.value.map(toRow));
const chartStyle = computed(() => ({
  minWidth: monthRows.value.length ? '760px' : undefined,
  height: `${44 + Math.max(monthRows.value.length, 1) * 56}px`,
}));
const rows = computed(() => {
  const list = monthRows.value;
  if (!drag.value) return list;
  const { mode, row, plan, current } = drag.value;
  if (mode === 'sort') return movePlanRow(list, row, current);
  if (!preview.value) return list;
  const result = list.slice();
  result[row] = toRow({ ...plan, ...preview.value });
  return result;
});

// 按下時用原始列和圖形名稱決定操作。後續即使游標跨列或跨過端點，也不重新判定。
function hitTest(event: ElementEvent): Gesture | null {
  const chart = planChart.value?.chart;
  if (!chart || !canModify.value || editor.value) return null;
  const { offsetX: x, offsetY: y } = event;
  const row = chart.convertFromPixel({ yAxisIndex: 0 }, y);
  const plan = visible.value[row];
  if (!plan) return null;
  if (x < gridLeft) {
    const mode = x < gripWidth ? 'sort' : 'edit';
    return { mode, plan, row, anchor: row, current: row, x, y };
  }
  if (!chart.containPixel({ gridIndex: 0 }, [x, y])) return null;
  const day = chart.convertFromPixel({ xAxisIndex: 0 }, x);
  if (!Number.isInteger(day) || day < 0 || day >= period.value.days) return null;
  const mode = monthRows.value[row]?.span ? event.target?.name : 'draw';
  if (mode !== 'draw' && mode !== 'start' && mode !== 'end' && mode !== 'move') return null;
  return { mode, plan, row, anchor: day, current: day, x, y };
}

// vue-echarts 會把 zr 事件綁到 getZr()，並在元件卸載時解除。
function startDrag(event: ElementEvent) {
  if (event.which && event.which !== 1) return;
  if ('touches' in event.event && event.event.touches.length > 1) return stopDrag();
  drag.value = hitTest(event);
}

function moveDrag(event: ElementEvent) {
  const gesture = drag.value;
  const chart = planChart.value?.chart;
  if (!chart || !canModify.value) return;
  if (!gesture) {
    const hit = hitTest(event);
    if (hit) chart.getZr().setCursorStyle(cursor[hit.mode]);
    return;
  }

  const { mode, x, y, anchor, current } = gesture;
  const sorting = mode === 'sort';
  const dx = Math.abs(event.offsetX - x);
  const dy = Math.abs(event.offsetY - y);
  const touchMove = event.zrByTouch && event.type === 'mousemove';
  const scrolling = touchMove && current === anchor && (sorting ? dx > dy : dy > dx);
  // 點名稱或沿另一個方向捲動時，保留瀏覽器原生捲動。
  if (mode === 'edit' || scrolling) {
    if (Math.max(dx, dy) > 6) stopDrag();
    return;
  }
  chart.getZr().setCursorStyle(sorting ? 'grabbing' : cursor[mode]);
  if (touchMove && event.event.cancelable) event.event.preventDefault();

  const value = sorting
    ? chart.convertFromPixel({ yAxisIndex: 0 }, event.offsetY)
    : chart.convertFromPixel({ xAxisIndex: 0 }, event.offsetX);
  const count = sorting ? visible.value.length : period.value.days;
  if (Number.isFinite(value)) gesture.current = Math.max(0, Math.min(count - 1, value));
}

function finishDrag(event: ElementEvent) {
  if (!drag.value || !canModify.value || !draft.value) return;
  moveDrag(event);
  if (!drag.value) return;
  const { mode, plan, row, current } = drag.value;
  const range = preview.value;
  stopDrag();
  if (mode === 'edit') return openEditor(plan.id);
  if (mode === 'sort') {
    draft.value = reorderVisiblePlans(draft.value, visible.value, row, current);
  } else if (range) {
    plan.plannedStartDate = range.plannedStartDate;
    plan.plannedEndDate = range.plannedEndDate;
  }
}

function stopDrag() {
  drag.value = null;
}

watch(month, stopDrag, { flush: 'sync' });
watch(drag, (gesture, _, onCleanup) => {
  if (!gesture) return;
  const controller = new AbortController();
  const { signal } = controller;
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') stopDrag();
  };
  window.addEventListener('blur', stopDrag, { signal });
  window.addEventListener('keydown', onKey, { signal });
  onCleanup(() => controller.abort());
});

function planTooltip(name: string, dates: string, days: number, note: string) {
  const content = document.createElement('div');
  // 遊戲名稱與備註一律用純文字呈現，保留使用者輸入的換行。
  content.textContent = `${name}\n${dates} · 共 ${days} 天`;
  if (note) content.textContent += `\n備註：${note}`;
  return content;
}

const chartOption = computed<EChartsOption>(() => {
  const days = period.value.days;
  const labels = rows.value;
  const color = textColor.value;
  const palette = chartColors.value;
  const onBar = surfaceColor.value;
  const lineStyle = { color: hexToRgba(color, 0.12) };
  const editable = canModify.value;
  const grip = editable ? '⠿   ' : '';
  const activeId = drag.value?.plan.id;

  const renderBar: CustomSeriesRenderItem = (_, api) => {
    const index = Number(api.value(0));
    const row = labels[index];
    if (!row?.span) return;
    const { startIndex, endExclusive, totalDays, continuesBefore, continuesAfter } = row.span;
    // 類別軸座標位於格子中央，每次重繪都以目前格寬換算左右邊界。
    const [cellWidth, cellHeight] = api.size!([1, 1]) as [number, number];
    const [center, y] = api.coord([startIndex, index]) as [number, number];
    const x = center - cellWidth / 2;
    const width = (endExclusive - startIndex) * cellWidth;
    const height = Math.min(30, cellHeight * 0.6);
    const left = continuesBefore ? 0 : 7;
    const right = continuesAfter ? 0 : 7;
    const top = y - height / 2;
    const textStyle = { y, fill: onBar, align: 'center', verticalAlign: 'middle' } as const;

    function label(text: string, x: number, font = 'bold 17px sans-serif') {
      const style = { ...textStyle, text, x, font };
      return { type: 'text' as const, silent: true, style };
    }

    function edge(name: 'start' | 'end', continues: boolean) {
      const start = name === 'start';
      const marker = start ? x + 8 : x + width - 8;
      if (continues) return [label(start ? '‹' : '›', marker)];
      if (!editable || width < 44) return [];
      return [
        {
          type: 'rect' as const,
          name,
          shape: { x: start ? x : x + width - 14, y: top, width: 14, height },
          style: { fill: 'transparent' },
        },
        label('│', marker),
      ];
    }

    const fill = palette[(Math.abs(row.id) - 1) % palette.length];
    const bar = {
      type: 'rect' as const,
      name: 'move',
      shape: { x, y: top, width, height, r: [left, right, right, left] },
      style: { fill, opacity: row.id === activeId ? 0.7 : 1 },
    };
    const children = [bar, ...edge('start', continuesBefore), ...edge('end', continuesAfter)];
    if (width >= 76) children.push(label(`${totalDays} 天`, x + width / 2, 'bold 12px sans-serif'));
    return { type: 'group', $mergeChildren: false, children };
  };

  return {
    animation: false,
    tooltip: {
      show: !drag.value,
      trigger: 'item',
      renderMode: 'html',
      appendTo: 'body',
      enterable: true,
      extraCssText:
        'white-space:pre-wrap;overflow-wrap:anywhere;max-width:min(360px,80vw);max-height:50vh;overflow-y:auto;',
      confine: true,
      backgroundColor: tooltipBackgroundColor.value,
      borderColor: tooltipBorderColor.value,
      textStyle: { color },
    },
    grid: { left: labels.length ? gridLeft : 12, right: 12, top: 34, bottom: 10 },
    xAxis: {
      type: 'category',
      position: 'top',
      data: Array.from({ length: days }, (_, index) => String(index + 1)),
      axisLabel: {
        color,
        interval: labels.length ? 0 : 'auto',
        showMinLabel: true,
        showMaxLabel: true,
      },
      axisLine: { lineStyle },
      axisTick: { show: false },
      splitLine: { show: true, interval: 0, lineStyle },
    },
    yAxis: {
      type: 'category',
      inverse: true,
      data: labels.map((row) => String(row.id)),
      axisLabel: {
        interval: 0,
        width: 168,
        overflow: 'truncate',
        align: editable ? 'left' : 'right',
        margin: editable ? gridLeft - 10 : 12,
        lineHeight: 20,
        color: (id) => (id === String(activeId) ? palette[0]! : color),
        formatter: (_, index) => {
          const row = labels[index];
          return row ? `${grip}${row.name}\n${row.dates}` : '';
        },
      },
      axisTick: { show: false },
      axisLine: { show: false },
      splitLine: { show: true, lineStyle },
      splitArea: {
        show: true,
        areaStyle: { color: [hexToRgba(palette[0]!, 0.05), 'transparent'] },
      },
    },
    series: [
      {
        id: 'user-game-plans',
        type: 'custom',
        clip: true,
        cursor: 'default',
        renderItem: renderBar,
        encode: { y: 0, x: [1, 2] },
        data: labels.flatMap(({ id, name, dates, note, span }, index) => {
          if (!span) return [];
          return {
            id: String(id),
            name,
            value: [index, span.startIndex, span.endExclusive - 1],
            tooltip: { formatter: () => planTooltip(name, dates, span.totalDays, note) },
          };
        }),
      },
    ],
  };
});
</script>

<style scoped>
.plan-chart {
  container-type: inline-size;
}

.plan-toolbar :deep(.v-toolbar__content) {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 12px;
  height: auto !important;
  min-height: 44px;
}

.plan-month {
  font-variant-numeric: tabular-nums;
}

.plan-months :deep(.v-date-picker-months__content) {
  padding-inline: 0;
  column-gap: 8px;
}

/* 提示和預覽共用相同空間，拖曳時日軸不會因換行而位移。 */
.plan-feedback {
  display: grid;
  align-items: center;
}

.plan-feedback > * {
  grid-area: 1 / 1;
}

.plan-search {
  flex: 1 1 200px;
  min-width: 0;
}

.plan-access:not(:focus-within) {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

@container (max-width: 680px) {
  .plan-toolbar :deep(.v-toolbar__content) {
    grid-template-columns: 1fr auto;
  }

  .plan-month {
    grid-column: 1 / -1;
    grid-row: 2;
  }
}

@container (max-width: 310px) {
  .plan-toolbar :deep(.v-toolbar__content) {
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
  }

  .plan-month {
    width: 100%;
    gap: 0 !important;
  }

  .plan-month :deep(.v-btn:not(.v-btn--icon)) {
    padding-inline: 4px;
  }

  .plan-actions {
    justify-content: center !important;
  }
}
</style>
