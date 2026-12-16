import type { AuthorDto } from './author-api';
import type { GameErogsItem } from './erogs-api';
import type { ApiResponse } from './user-api';

export type UpdateArticleBody = {
  title: string;
  content: string;
};

export type CreateArticleBody = UpdateArticleBody & {
  gameErogsId: number;
};

export type ArticleItem = {
  userId: number;
  gameErogsId: number;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  user?: AuthorDto;
  gameErogs?: GameErogsItem;
};

export type ArticleListResponse = ApiResponse<ArticleItem[]>;
