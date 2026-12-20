export function parseGameRating(input: string | null) {
  const text = input?.trim();
  if (!text) return { score: null, error: '' };

  const score = Number(text);
  if (!/^\d+(?:\.\d)?$/.test(text) || score > 100) {
    return { score: null, error: '評分需為 0 至 100 分，最多一位小數' };
  }
  return { score, error: '' };
}
