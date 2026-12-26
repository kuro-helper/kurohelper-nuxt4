import { defineEventHandler, getRouterParam, setResponseHeader } from 'h3';
import type { ApiResponse } from '../../../../app/types/user-api';
import type { GetUserGamePlansDto } from '../../../../app/types/user-game-plan-api';
import { fetchUpstreamApi } from '../../../utils/upstreamApi';

export default defineEventHandler((event) => {
  const id = String(getRouterParam(event, 'id') ?? '').trim();
  setResponseHeader(event, 'Cache-Control', 'private, no-store');
  return fetchUpstreamApi<ApiResponse<GetUserGamePlansDto>>(
    `/api/user/${encodeURIComponent(id)}/plans`,
    {},
    event,
  );
});
