import { defineEventHandler } from 'h3';
import type { ApiResponse, RegisterData } from '../../../app/types/user-api';
import { readJsonBody } from '../../utils/readJsonBody';
import { postUpstreamApi } from '../../utils/upstreamApi';

export default defineEventHandler(async (event): Promise<ApiResponse<RegisterData | null>> => {
  const parsed = await readJsonBody(event);
  if (!parsed.ok) return { message: parsed.message, data: null };
  return postUpstreamApi<ApiResponse<RegisterData>>('/api/auth/register', parsed.value);
});
