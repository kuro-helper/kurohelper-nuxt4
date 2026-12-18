export const GAME_COMMENT_LIMIT = 100;

// 與後端 utf8.RuneCountInString 一樣，以 Unicode 碼點計數。
export function gameCommentLength(comment: string) {
  return Array.from(comment).length;
}

export function gameCommentError(comment: string) {
  return gameCommentLength(comment) > GAME_COMMENT_LIMIT
    ? `短評論最多 ${GAME_COMMENT_LIMIT} 個字元`
    : '';
}

export function gameCommentPayload(comment: string) {
  return comment.trim() ? comment : '';
}
