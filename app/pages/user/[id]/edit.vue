<template>
  <v-container max-width="md" class="py-8 px-4">
    <v-card variant="outlined" class="rounded-xl pa-6 pa-md-8">
      <div class="d-flex align-center justify-space-between flex-wrap ga-2 mb-6">
        <div>
          <h1 class="text-h5 font-weight-bold mb-1">修改個人資料</h1>
          <p class="text-body-2 text-medium-emphasis mb-0">說明／簡介支援 Markdown</p>
        </div>
        <v-btn variant="text" class="text-none" :to="`/user/${idParam}`">返回個人頁</v-btn>
      </div>

      <v-sheet
        v-if="!canEditProfile"
        rounded="xl"
        border
        color="surface-variant"
        class="pa-8 text-center"
      >
        <v-icon size="48" color="error" class="mb-4">mdi-alert-circle-outline</v-icon>
        <p class="text-body-1 font-weight-medium mb-4">無法修改個人資料</p>
        <v-btn color="primary" variant="tonal" class="text-none" :to="`/user/${idParam}`">
          返回個人頁
        </v-btn>
      </v-sheet>

      <div v-else-if="profilePending" class="d-flex justify-center py-16">
        <v-progress-circular indeterminate color="primary" size="40" />
      </div>

      <LoadErrorState
        v-else-if="profileFailed"
        :message="profileErrorMessage"
        detail="無法載入使用者資料，請稍後再試。"
        @retry="refreshProfile()"
      />

      <form v-else class="d-flex flex-column ga-6" @submit.prevent="onSubmit">
        <div class="d-flex flex-column align-center ga-3">
          <v-avatar size="120" rounded="lg" class="avatar-display">
            <v-img v-if="displayAvatar" :src="displayAvatar" alt="" cover />
            <span v-else class="text-h3">{{ initials }}</span>
          </v-avatar>
        </div>

        <v-text-field
          v-model="form.avatar"
          label="大頭照 URL"
          placeholder="https://..."
          :error-messages="avatarError"
          hide-details="auto"
        />

        <v-text-field
          v-if="authUser?.userName"
          :model-value="authUser.userName"
          label="登入帳號"
          readonly
          hide-details="auto"
        />

        <v-text-field v-model="form.nickName" label="暱稱" hide-details="auto" />
        <v-textarea
          v-model="form.description"
          label="說明／簡介（Markdown）"
          rows="4"
          auto-grow
          hide-details="auto"
        />

        <div v-if="form.description.trim()" class="preview-block">
          <div class="text-caption text-medium-emphasis mb-2">簡介預覽</div>
          <v-sheet rounded="lg" border class="pa-4">
            <MarkdownContent :source="form.description" />
          </v-sheet>
        </div>

        <v-sheet rounded="lg" border color="surface-variant" class="pa-4">
          <v-switch
            v-model="form.privateGameData"
            color="primary"
            hide-details
            :label="form.privateGameData ? '已啟用：隱藏個人建檔資料' : '已關閉：公開個人建檔資料'"
          />
          <p class="text-body-2 text-medium-emphasis mb-0 mt-1">
            啟用後，其他使用者將無法查看你的遊戲建檔紀錄。
          </p>
        </v-sheet>

        <v-btn
          color="primary"
          type="submit"
          size="large"
          class="text-none align-self-end"
          :loading="submitting"
          :disabled="submitting || !!avatarError"
        >
          確定更新
        </v-btn>
      </form>
    </v-card>

    <v-snackbar v-model="snackbar" :color="snackbarColor" :timeout="3000">
      {{ snackbarText }}
    </v-snackbar>
  </v-container>
</template>

<script setup lang="ts">
import { imageUrlError, validateAvatarUrlReachable } from '~/utils/avatarUrl';
import { apiErrorUserMessage, logApiError } from '~/utils/apiError';
import { authErrorMessage } from '~/composables/useAuth';
import type {
  ApiResponse,
  FetchErrorLike,
  GetUserGameDto,
  UpdateUserBody,
  UserProfileDto,
} from '~/types/user-api';

useSeoMeta({ robots: 'noindex, nofollow, noarchive' });

const { idParam, authUser, refreshAuth, syncAuth, canEditProfile } = useUserProfileAccess();
await syncAuth();

const emptyApiResponse = <T,>(data: T): ApiResponse<T> => ({
  message: '',
  data,
});

const {
  data: profileResponse,
  pending: profilePending,
  error: profileError,
  status: profileStatus,
  refresh: refreshProfile,
} = useFetch<ApiResponse<GetUserGameDto>, FetchErrorLike>(
  () => `/api/user/${encodeURIComponent(idParam.value)}/game`,
  {
    watch: [idParam, () => authUser.value?.id],
    server: false,
    immediate: false,
    default: () =>
      emptyApiResponse<GetUserGameDto>({
        user: {
          id: 0,
          nickName: '',
          discordId: '',
          avatar: '',
          description: '',
          privateGameData: false,
          role: 0,
          createdAt: '',
          updatedAt: '',
        },
        games: [],
      }),
  },
);

watch(
  canEditProfile,
  (allowed) => {
    if (allowed) refreshProfile();
  },
  { immediate: true },
);

watch(profileError, (err) => {
  if (err) logApiError(err);
});

const profileFailed = computed(() => profileStatus.value === 'error');
const profileErrorMessage = computed(() =>
  profileError.value ? apiErrorUserMessage(profileError.value) : '請稍後再試。',
);

const form = reactive({
  nickName: '',
  description: '',
  avatar: '',
  privateGameData: false,
});

const submitting = ref(false);
const snackbar = ref(false);
const snackbarText = ref('');
const snackbarColor = ref<'success' | 'error'>('success');

watch(
  () => profileResponse.value?.data.user,
  (profile) => {
    if (!profile) return;
    form.nickName = profile.nickName?.trim() ?? '';
    form.description = profile.description?.trim() ?? '';
    form.avatar = profile.avatar?.trim() ?? '';
    form.privateGameData = profile.privateGameData ?? false;
  },
  { immediate: true },
);

const avatarChanged = computed(
  () => form.avatar.trim() !== (profileResponse.value?.data.user.avatar?.trim() ?? ''),
);
const avatarError = computed(() => (avatarChanged.value ? imageUrlError(form.avatar) : ''));
const displayAvatar = computed(() => (imageUrlError(form.avatar) ? '' : form.avatar.trim()));

const initials = computed(() => {
  const n = profileResponse.value?.data.user.nickName?.trim() || '';
  return n ? n.slice(0, 1).toUpperCase() : '?';
});

const showSnackbar = (text: string, color: 'success' | 'error') => {
  snackbarText.value = text;
  snackbarColor.value = color;
  snackbar.value = true;
};

const onSubmit = async () => {
  const nickName = form.nickName.trim();
  if (!nickName) {
    showSnackbar('暱稱不可為空', 'error');
    return;
  }

  const avatar = form.avatar.trim();

  submitting.value = true;
  try {
    const error = avatarChanged.value ? await validateAvatarUrlReachable(avatar) : null;
    if (error) {
      showSnackbar(error, 'error');
      return;
    }

    const body: UpdateUserBody = {
      nickName,
      description: form.description.trim(),
      avatar,
      privateGameData: form.privateGameData,
    };

    await $fetch<ApiResponse<UserProfileDto>>(`/api/user/${encodeURIComponent(idParam.value)}`, {
      method: 'PUT',
      body,
    });

    await refreshAuth();
    await refreshProfile();
    showSnackbar('個人資料已更新', 'success');
  } catch (err) {
    logApiError(err);
    showSnackbar(authErrorMessage(err, '更新失敗，請稍後再試'), 'error');
  } finally {
    submitting.value = false;
  }
};
</script>

<style scoped>
.preview-block {
  min-width: 0;
}

.avatar-display {
  border: 2px solid rgba(var(--v-theme-outline), 0.5);
}
</style>
