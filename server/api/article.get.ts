import { defineEventHandler, getQuery, setResponseHeader } from 'h3';
import type { ArticleListResponse } from '../../app/types/article-api';
import { fetchUpstreamApi } from '../utils/upstreamApi';

export default defineEventHandler((event) => {
  const { userId, gameErogsId } = getQuery(event);
  setResponseHeader(event, 'Cache-Control', 'private, no-store');
  return fetchUpstreamApi<ArticleListResponse>('/api/article', { userId, gameErogsId }, event);
});
