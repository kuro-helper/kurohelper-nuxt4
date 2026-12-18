import { defineEventHandler, getQuery } from 'h3';
import type { GameCommentListResponse } from '../../app/types/comment-api';
import { fetchUpstreamApi } from '../utils/upstreamApi';

export default defineEventHandler((event) => {
  const { gameErogsId } = getQuery(event);
  return fetchUpstreamApi<GameCommentListResponse>('/api/comment', { gameErogsId }, event);
});
