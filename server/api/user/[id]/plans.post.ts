import { defineEventHandler, getRouterParam, setResponseStatus } from 'h3';
import type { ApiResponse } from '../../../../app/types/user-api';
import type {
  ApplyUserGamePlansBody,
  ApplyUserGamePlansDto,
} from '../../../../app/types/user-game-plan-api';
import { readJsonBody } from '../../../utils/readJsonBody';
import { postUpstreamApi } from '../../../utils/upstreamApi';

export default defineEventHandler(
  async (event): Promise<ApiResponse<ApplyUserGamePlansDto | null>> => {
    const id = String(getRouterParam(event, 'id') ?? '').trim();
    const parsed = await readJsonBody(event);
    if (!parsed.ok) return { message: parsed.message, data: null };

    const body = parsed.value as ApplyUserGamePlansBody | null;
    if (!Array.isArray(body?.plans)) {
      setResponseStatus(event, 400);
      return { message: '請求格式錯誤', data: null };
    }
    return postUpstreamApi<ApiResponse<ApplyUserGamePlansDto>>(
      `/api/user/${encodeURIComponent(id)}/plans`,
      body,
      event,
    );
  },
);
