export type ApiResponse<T> = {
  message: string;
  data: T;
};

export type UserItem = {
  id: number;
  nickName: string;
  discordId: string;
  avatar: string;
  privateGameData: boolean;
  role: number;
  createdAt: string;
  updatedAt: string;
};

export type UserGameBrandErogsDto = {
  id: number;
  name: string;
  disband: boolean;
  gameCount: number;
  createdAt: string;
  updatedAt: string;
};

export type UserGameErogsDto = {
  id: number;
  brandErogsId: number;
  name: string;
  image: string;
  imageFromGame: boolean;
  createdAt: string;
  updatedAt: string;
  brandErogs?: UserGameBrandErogsDto;
};

export type FinishedUserGame = {
  userId: number;
  nickName?: string;
  gameErogsId: number;
  startDate?: string;
  finishedDate?: string;
  gameErogs?: UserGameErogsDto;
};

export type UserGameDto = {
  userId: number;
  gameErogsId: number;
  status: number;
  wishListMark: boolean;
  blackListMark: boolean;
  rating: number | null;
  comment: string;
  startDate?: string;
  finishedDate?: string;
  createdAt: string;
  updatedAt: string;
  gameErogs?: UserGameErogsDto;
};

export type UserProfileDto = {
  id: number;
  userName?: string;
  nickName: string;
  discordId: string;
  avatar: string;
  description: string;
  privateGameData: boolean;
  role: number;
  createdAt: string;
  updatedAt: string;
};

export type GetUserGameDto = {
  user: UserProfileDto;
  games: UserGameDto[];
};

export type UpdateUserBody = {
  nickName: string;
  description: string;
  avatar: string;
  privateGameData: boolean;
};

export type UpdateUserGameBody = {
  status: number;
  wishListMark: boolean;
  blackListMark: boolean;
  startDate: string | null;
  finishedDate: string | null;
  rating: number | null;
  comment: string;
};

export type CreateUserGameBody = UpdateUserGameBody & {
  gameErogsId: number;
};

export type ApiErrorResponse = {
  message?: string;
  data?: null;
};

export type FetchErrorData = {
  error?: string;
  message?: string;
} | null;

export type FetchErrorLike = {
  statusCode?: number;
  status?: number;
  statusText?: string;
  statusMessage?: string;
  message?: string;
  data?: ApiErrorResponse | FetchErrorData;
};

export type RegisterBody = {
  registerId: string;
  userName: string;
  password: string;
};

export type RegisterData = {
  discordId: string;
  userName: string;
};

export type RegisterLookupData = {
  discordId: string;
};
