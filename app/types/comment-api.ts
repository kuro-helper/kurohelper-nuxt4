import type { AuthorDto } from './author-api';
import type { ApiResponse } from './user-api';

export type GameCommentItem = {
  userId: number;
  gameErogsId: number;
  comment: string;
  rating: number | null;
  updatedAt: string;
  user: AuthorDto;
};

export type GameCommentListResponse = ApiResponse<GameCommentItem[]>;
