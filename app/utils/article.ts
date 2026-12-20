import type { CreateArticleBody } from '../types/article-api';

export function parseArticleParam(value: string | string[] | undefined): number | null {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

export function createArticleBody(
  gameErogsId: number | undefined,
  title: string,
  content: string,
): CreateArticleBody | null {
  if (!gameErogsId || gameErogsId < 1 || !Number.isSafeInteger(gameErogsId)) return null;
  if (!title.trim() || !content.trim()) return null;
  return { gameErogsId, title: title.trim(), content };
}

export function articleDate(value: string) {
  return new Date(value).toLocaleDateString('zh-TW', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}
