import type { LocalErogsGame } from '../../../../app/types/kurohelper-api';
import type { ApiResponse } from '../../../../app/types/user-api';
import { forwardGetByRouterParam } from '../../../utils/forwardUpstream';

export default forwardGetByRouterParam<ApiResponse<LocalErogsGame>>(
  (id) => `/api/kurohelper/game/${encodeURIComponent(id)}`,
);
