import type { UserGameErogsDto } from './user-api';

export type UserGamePlanChange = {
  mode: 'create' | 'update' | 'delete';
  id: number;
  gameErogsId: number;
  plannedStartDate: string | null;
  plannedEndDate: string | null;
  sortOrder: number;
  note: string;
};

export type ApplyUserGamePlansBody = {
  plans: UserGamePlanChange[];
};

export type UserGamePlanChangeResult = {
  mode: UserGamePlanChange['mode'];
  id: number;
};

export type ApplyUserGamePlansDto = {
  results: UserGamePlanChangeResult[];
};

export type UserGamePlanDto = {
  id: number;
  gameErogsId: number;
  plannedStartDate: string | null;
  plannedEndDate: string | null;
  sortOrder: number;
  note: string;
  createdAt: string;
  updatedAt: string;
  gameErogs?: UserGameErogsDto;
};

export type GetUserGamePlansDto = {
  userId: number;
  plans: UserGamePlanDto[];
};
