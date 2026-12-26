import { addMonths, format, getDaysInMonth, parseISO } from 'date-fns';
import type {
  ApplyUserGamePlansBody,
  UserGamePlanChange,
  UserGamePlanChangeResult,
} from '../types/user-game-plan-api';

type Plan = Omit<UserGamePlanChange, 'mode'>;
type PlanDates = Pick<Plan, 'plannedStartDate' | 'plannedEndDate'>;
type PlanMonth = ReturnType<typeof getPlanMonth>;

const editableFields = ['plannedStartDate', 'plannedEndDate', 'sortOrder', 'note'] as const;

// 只取 API 欄位，避免送出顯示名稱或其他查詢資料。
function toPlanChange(mode: UserGamePlanChange['mode'], plan: Plan): UserGamePlanChange {
  const { gameErogsId, plannedStartDate, plannedEndDate, sortOrder, note } = plan;
  const id = mode === 'create' ? 0 : plan.id;
  return { mode, id, gameErogsId, plannedStartDate, plannedEndDate, sortOrder, note };
}

export function buildPlanChanges(saved: Plan[], draft: Plan[]): ApplyUserGamePlansBody {
  const remaining = new Map(saved.map((plan) => [plan.id, plan]));
  const plans: UserGamePlanChange[] = [];
  for (const plan of draft) {
    const original = remaining.get(plan.id);
    if (plan.id < 0) {
      plans.push(toPlanChange('create', plan));
    } else if (original && editableFields.some((key) => plan[key] !== original[key])) {
      plans.push(toPlanChange('update', plan));
    }
    remaining.delete(plan.id);
  }
  for (const plan of remaining.values()) plans.push(toPlanChange('delete', plan));
  return { plans };
}

export function countPlanChanges(plans: UserGamePlanChange[]) {
  const counts = { create: 0, update: 0, delete: 0 };
  for (const plan of plans) counts[plan.mode]++;
  return counts;
}

// 後端按送出順序回傳結果，只有新增列會取得新的 ID。
export function matchesPlanResults(
  plans: UserGamePlanChange[],
  results?: UserGamePlanChangeResult[],
) {
  if (!Array.isArray(results) || results.length !== plans.length) return false;
  const ids = new Set<number>();
  return plans.every(({ mode, id }, index) => {
    const result = results[index];
    if (!result || result.mode !== mode || ids.has(result.id)) return false;
    ids.add(result.id);
    return mode === 'create' ? Number.isSafeInteger(result.id) && result.id > 0 : result.id === id;
  });
}

// 回應遺失時，以正式 ID 比對既有列。新增列還沒有正式 ID，每筆只能配對一次。
export function matchesPlanSnapshot(expected: Plan[], received: Plan[], original: Plan[]) {
  if (expected.length !== received.length) return false;
  const originalIds = new Set(original.map((plan) => plan.id));
  const byId = new Map(received.map((plan) => [plan.id, plan]));
  const additions = received.filter((plan) => !originalIds.has(plan.id));
  return expected.every((plan) => {
    const matches = (row: Plan) =>
      row.gameErogsId === plan.gameErogsId && editableFields.every((key) => row[key] === plan[key]);
    if (plan.id > 0) {
      const row = byId.get(plan.id);
      return row && matches(row);
    }
    const index = additions.findIndex(matches);
    if (index === -1) return false;
    additions.splice(index, 1);
    return true;
  });
}

export function shiftPlanMonth(month: string, offset: number) {
  const next = addMonths(parseISO(`${month}-01`), offset);
  return next.getFullYear() >= 1 && next.getFullYear() <= 9999 ? format(next, 'yyyy-MM') : month;
}

export function getPlanMonth(month: string) {
  const start = `${month}-01`;
  const days = getDaysInMonth(parseISO(start));
  return { start, end: `${month}-${days}`, days };
}

// YYYY-MM-DD 以 UTC 午夜換算日序，避免日光節約時間造成一天只有 23 或 25 小時。
function calendarDay(date: string) {
  return Date.parse(`${date}T00:00:00Z`) / 86_400_000;
}

function planRange(start: number, end: number) {
  const date = (day: number) => new Date(day * 86_400_000).toISOString().slice(0, 10);
  return {
    plannedStartDate: date(start),
    plannedEndDate: date(end),
    totalDays: end - start + 1,
  };
}

const firstDay = calendarDay('0001-01-01');
const lastDay = calendarDay('9999-12-31');

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function adjustPlanRange(plan: PlanDates, mode: 'move' | 'start' | 'end', delta: number) {
  if (!plan.plannedStartDate || !plan.plannedEndDate) return null;
  const start = calendarDay(plan.plannedStartDate);
  const end = calendarDay(plan.plannedEndDate);
  if (mode === 'start') return planRange(clamp(start + delta, firstDay, end), end);
  if (mode === 'end') return planRange(start, clamp(end + delta, start, lastDay));

  // 平移時整段一起限制在 API 支援的年份內，不能各自截短兩端。
  const offset = clamp(delta, firstDay - start, lastDay - end);
  return planRange(start + offset, end + offset);
}

export function movePlanRow<T extends { id: number }>(rows: T[], from: number, to: number) {
  const source = rows[from];
  if (from === to || !source || !rows[to]) return rows;
  const moved = rows.slice();
  moved.splice(from, 1);
  moved.splice(to, 0, source);
  return moved;
}

export function reorderVisiblePlans<T extends { id: number; sortOrder: number }>(
  plans: T[],
  visible: T[],
  from: number,
  to: number,
) {
  const reordered = movePlanRow(visible, from, to);
  if (reordered === visible) return plans;

  // 只把可見的排程填回原本的位置，隱藏列和不連號的順位都保留。
  let index = 0;
  return plans.map((slot) => {
    if (slot.id !== visible[index]?.id) return slot;
    const plan = reordered[index++]!;
    return plan.id === slot.id ? slot : { ...plan, sortOrder: slot.sortOrder };
  });
}

// ECharts 類別軸從 0 起算，拖出月份時停在當月首日或末日。
export function drawPlanRange(month: PlanMonth, anchor: number, current: number) {
  const origin = calendarDay(month.start);
  const day = (index: number) => origin + clamp(index, 0, month.days - 1);
  return planRange(day(Math.min(anchor, current)), day(Math.max(anchor, current)));
}

export function getPlanSpan(plan: PlanDates, month: PlanMonth) {
  const { plannedStartDate, plannedEndDate } = plan;
  if (!plannedStartDate || !plannedEndDate) return null;

  // 第 1 日的左邊界為 0。結束日也算入排程，因此右邊界取次日零點。
  const origin = calendarDay(month.start);
  const start = calendarDay(plannedStartDate) - origin;
  const end = calendarDay(plannedEndDate) + 1 - origin;
  const startIndex = Math.max(0, start);
  const endExclusive = Math.min(month.days, end);
  if (!(startIndex < endExclusive)) return null;

  return {
    startIndex,
    endExclusive,
    totalDays: end - start,
    continuesBefore: start < 0,
    continuesAfter: end > month.days,
  };
}

export function plansForMonth<T extends PlanDates>(
  plans: T[],
  month: PlanMonth,
  includeUnscheduled: boolean,
) {
  return plans.filter(({ plannedStartDate: start, plannedEndDate: end }) => {
    if (!start || !end) return includeUnscheduled;
    // API 回傳固定寬度的日曆日，直接比較即可保留跨月的原始起訖日。
    return start <= month.end && end >= month.start;
  });
}
