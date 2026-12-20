<template>
  <v-container max-width="lg" class="py-8 px-4">
    <v-card
      variant="outlined"
      class="rounded-xl overflow-hidden"
      style="
        background: linear-gradient(
          160deg,
          rgba(255, 255, 255, 0.06) 0%,
          rgba(255, 255, 255, 0.015) 100%
        );
      "
    >
      <v-card-text class="pa-6 pa-md-8">
        <div v-if="gamesInitialLoading" class="d-flex justify-center py-16">
          <v-progress-circular indeterminate color="primary" size="40" />
        </div>

        <LoadErrorState
          v-else-if="gamesFailed"
          :message="gamesErrorMessage"
          detail="無法載入使用者資料，請稍後再試。"
          @retry="refreshGames()"
        />

        <template v-else>
          <div class="d-flex ga-4 align-center justify-space-between mb-6">
            <div class="d-flex ga-4 align-start flex-grow-1 min-w-0">
              <v-avatar size="96" rounded="lg">
                <v-img v-if="user.avatar" :src="user.avatar" alt="" cover />
                <span v-else class="text-h4">{{ initials }}</span>
              </v-avatar>
              <div class="flex-grow-1 min-w-0">
                <UserIdentity :nick-name="user.nickName" :user-name="user.userName" size="lg" />
                <div class="d-flex flex-wrap ga-2 mt-2">
                  <UserRoleChip :role="user.role" />
                </div>
              </div>
            </div>
            <v-btn
              v-if="canEditProfile"
              color="primary"
              variant="flat"
              class="text-none flex-shrink-0"
              prepend-icon="mdi-account-edit"
              :to="`/user/${idParam}/edit`"
            >
              修改個人資料
            </v-btn>
          </div>

          <v-sheet rounded="xl" border color="surface-variant" class="pa-5 mb-6">
            <div class="text-subtitle-2 mb-2">說明／簡介</div>
            <MarkdownContent
              v-if="user.description"
              :source="user.description"
              class="text-medium-emphasis"
            />
            <p v-else class="text-body-1 text-medium-emphasis mb-0">（無）</p>
          </v-sheet>

          <UserGameBrandChart v-if="!showPrivateGamesLock" :games="userGames" class="mb-6" />

          <v-divider class="mb-6" />

          <div class="d-flex flex-wrap ga-2 mb-6">
            <v-chip label>建立時間：{{ formatLocalDate(user.createdAt) }}</v-chip>
            <v-chip label>更新時間：{{ formatLocalDate(user.updatedAt) }}</v-chip>
          </div>

          <div class="game-toolbar d-flex align-center justify-space-between flex-wrap ga-2 mb-4">
            <div class="game-toolbar__left d-flex align-center flex-wrap ga-2 min-w-0">
              <div class="text-h5 font-weight-bold">遊戲紀錄（UserGame）</div>
              <template v-if="!showPrivateGamesLock">
                <v-btn
                  icon="mdi-filter"
                  variant="tonal"
                  size="small"
                  rounded="xl"
                  class="status-filter-btn"
                  @click="toggleStatusFilter"
                >
                  <v-icon>{{ statusFilter === null ? 'mdi-filter' : 'mdi-filter-outline' }}</v-icon>
                  <v-tooltip activator="parent" location="bottom">
                    {{ statusFilterLabel }}
                  </v-tooltip>
                </v-btn>
                <div class="status-filter-chip-slot">
                  <v-chip
                    v-if="statusFilter !== null"
                    size="small"
                    variant="tonal"
                    :color="userGameStatusColor(statusFilter!)"
                    label
                  >
                    {{ statusFilterLabel }}
                  </v-chip>
                </div>
                <v-text-field
                  v-model="nameKeyword"
                  class="game-name-filter"
                  density="compact"
                  variant="outlined"
                  hide-details
                  clearable
                  single-line
                  placeholder="篩選遊戲名稱"
                  prepend-inner-icon="mdi-magnify"
                />
              </template>
            </div>
            <div
              v-if="!showPrivateGamesLock"
              class="game-toolbar__right d-flex align-center flex-wrap ga-2"
            >
              <v-btn
                v-if="canEditProfile"
                color="primary"
                variant="tonal"
                class="text-none"
                prepend-icon="mdi-plus-circle-outline"
                @click="openGameCreateModal"
              >
                建檔
              </v-btn>
              <v-btn
                v-if="canEditProfile"
                :color="tableEditUnlocked ? 'primary' : undefined"
                variant="tonal"
                class="text-none"
                @click="toggleTableEdit"
              >
                <v-icon start>
                  {{ tableEditUnlocked ? 'mdi-lock-open-variant' : 'mdi-lock' }}
                </v-icon>
                修改
              </v-btn>
              <v-chip size="small" variant="tonal" color="primary"
                >{{ filteredUserGames.length }} 筆</v-chip
              >
              <template v-if="gameViewMode === 'card' && gamePages.length > 0">
                <v-btn
                  icon="mdi-chevron-left"
                  variant="tonal"
                  size="small"
                  rounded="xl"
                  :disabled="gamePage <= 0"
                  @click="gamePage--"
                />
                <span class="text-body-2 text-medium-emphasis text-no-wrap">
                  {{ gamePage + 1 }} / {{ gamePages.length }}
                </span>
                <v-btn
                  icon="mdi-chevron-right"
                  variant="tonal"
                  size="small"
                  rounded="xl"
                  :disabled="gamePage >= gamePages.length - 1"
                  @click="gamePage++"
                />
              </template>
              <v-btn-toggle
                v-model="gameViewMode"
                mandatory
                density="compact"
                variant="flat"
                class="sliding-toggle sliding-toggle--icons"
                :class="{ 'sliding-toggle--second': gameViewMode === 'table' }"
                aria-label="遊戲紀錄檢視方式"
              >
                <v-btn value="card" size="small"><v-icon start>mdi-view-grid</v-icon>卡片</v-btn>
                <v-btn value="table" size="small"><v-icon start>mdi-table</v-icon>表格</v-btn>
              </v-btn-toggle>
            </div>
          </div>

          <v-sheet
            v-if="showPrivateGamesLock"
            rounded="xl"
            border
            color="surface-variant"
            class="private-games-state pa-10 text-center"
          >
            <v-icon size="56" color="medium-emphasis" class="mb-4">mdi-lock-outline</v-icon>
            <p class="text-body-1 font-weight-medium mb-2">此使用者的遊戲資料已設為私人</p>
            <p class="text-body-2 text-medium-emphasis mb-0">
              該使用者已將個人建檔資料設為不公開，無法查看遊戲紀錄。
            </p>
          </v-sheet>

          <template v-else>
            <v-sheet
              v-if="filteredUserGames.length === 0 && !gamesPending"
              rounded="xl"
              border
              color="surface-variant"
              class="empty-state pa-8 text-center"
            >
              <v-img :src="PLACEHOLDER_IMAGE_URL" alt="" max-width="120" class="mx-auto mb-4" />
              <p class="text-body-2 text-medium-emphasis mb-0">
                {{ gamesEmptyMessage }}
              </p>
            </v-sheet>

            <div v-else class="game-view-stack">
              <Transition :name="slideName">
                <div v-show="gameViewMode === 'card'" class="game-view-layer">
                  <v-window v-model="gamePage" class="carousel-window" :touch="false">
                    <v-window-item
                      v-for="(page, pageIndex) in gamePages"
                      :key="`game-page-${pageIndex}`"
                    >
                      <div
                        class="game-grid"
                        :style="{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }"
                      >
                        <v-card
                          v-for="(ug, idx) in page"
                          :key="`${ug.gameErogsId}-${pageIndex}-${idx}`"
                          rounded="xl"
                          variant="outlined"
                          class="game-card d-flex flex-column"
                          :class="{
                            'game-card--status': !!userGameStatusColor(ug.status),
                            'game-card--editable': tableEditUnlocked,
                          }"
                          :style="userGameStatusThemeStyle(ug.status)"
                          @click="onGameEditClick(ug)"
                        >
                          <v-img
                            :src="gameImage(ug)"
                            height="140"
                            cover
                            class="flex-shrink-0 game-card-img"
                            :eager="pageIndex === 0 && idx < 8"
                          >
                            <template #placeholder>
                              <div class="fill-height game-img-placeholder" />
                            </template>
                          </v-img>

                          <v-card-item class="pb-2">
                            <v-card-title
                              :title="gameTitle(ug)"
                              class="game-title text-subtitle-1 font-weight-bold pa-0"
                            >
                              <span class="game-title-text">{{ gameTitle(ug) }}</span>
                            </v-card-title>
                            <v-card-subtitle class="pa-0 mt-2">
                              <div class="d-flex flex-wrap ga-2">
                                <v-chip size="small" variant="tonal" color="info">
                                  ID：{{ ug.gameErogsId }}
                                </v-chip>
                                <v-chip
                                  size="small"
                                  :color="userGameStatusColor(ug.status)"
                                  variant="tonal"
                                >
                                  {{ userGameStatusLabel(ug.status) }}
                                </v-chip>
                                <GameRatingChip :rating="ug.rating" />
                                <v-chip
                                  v-if="ug.wishListMark"
                                  size="small"
                                  variant="tonal"
                                  color="error"
                                  prepend-icon="mdi-heart"
                                >
                                  願望清單
                                </v-chip>
                                <v-chip
                                  v-if="ug.blackListMark"
                                  size="small"
                                  variant="tonal"
                                  color="warning"
                                  prepend-icon="mdi-cancel"
                                >
                                  黑名單
                                </v-chip>
                              </div>
                            </v-card-subtitle>
                          </v-card-item>

                          <v-card-text class="pt-0 mt-auto">
                            <div class="game-meta">
                              <div class="game-meta-row">
                                <span class="game-meta-label">開始時間</span>
                                <span class="game-meta-value">{{
                                  formatUserGameDate(ug.startDate)
                                }}</span>
                              </div>
                              <div class="game-meta-row">
                                <span class="game-meta-label">結束時間</span>
                                <span class="game-meta-value">{{
                                  formatUserGameDate(ug.finishedDate)
                                }}</span>
                              </div>
                              <div class="game-meta-row">
                                <span class="game-meta-label">建立</span>
                                <span class="game-meta-value text-medium-emphasis">{{
                                  formatLocalDate(ug.createdAt)
                                }}</span>
                              </div>
                              <div class="game-meta-row">
                                <span class="game-meta-label">更新</span>
                                <span class="game-meta-value text-medium-emphasis">{{
                                  formatLocalDate(ug.updatedAt)
                                }}</span>
                              </div>
                            </div>
                          </v-card-text>
                        </v-card>
                      </div>
                    </v-window-item>
                  </v-window>
                </div>
              </Transition>

              <Transition :name="slideName">
                <div
                  v-if="tableReady"
                  v-show="gameViewMode === 'table'"
                  class="game-table-panel game-view-layer"
                >
                  <v-table density="comfortable" class="rounded border bg-surface game-table">
                    <thead>
                      <tr>
                        <th class="text-start">遊戲名稱</th>
                        <th class="text-start">狀態</th>
                        <th v-for="col in tableSortColumns" :key="col.key" class="text-start">
                          <button
                            type="button"
                            class="game-table-sort-btn"
                            @click="toggleTableSort(col.key)"
                          >
                            <span>{{ col.label }}</span>
                            <v-icon
                              size="14"
                              class="game-table-sort-icon"
                              :class="{
                                'game-table-sort-icon--active': tableSortKey === col.key,
                                'game-table-sort-icon--asc':
                                  tableSortKey === col.key && tableSortDir === 'asc',
                              }"
                            >
                              mdi-menu-down
                            </v-icon>
                          </button>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr
                        v-for="(ug, idx) in tableUserGames"
                        :key="`table-${ug.gameErogsId}-${idx}`"
                        class="game-table-row"
                        :class="{ 'game-table-row--clickable': tableEditUnlocked }"
                        @click="onGameEditClick(ug)"
                      >
                        <td class="game-name-td">
                          <div class="game-name-cell">
                            <span v-if="gameMarks(ug)" class="game-name-cell__marks">{{
                              gameMarks(ug)
                            }}</span>
                            <span class="game-name-cell__title" :title="gameTitle(ug)">{{
                              gameTitle(ug)
                            }}</span>
                          </div>
                        </td>
                        <td>
                          <v-chip
                            size="small"
                            :color="userGameStatusColor(ug.status)"
                            variant="tonal"
                          >
                            {{ userGameStatusLabel(ug.status) }}
                          </v-chip>
                        </td>
                        <td class="text-no-wrap">
                          <GameRatingChip v-if="ug.rating != null" :rating="ug.rating" />
                          <span v-else class="text-medium-emphasis">—</span>
                        </td>
                        <td class="text-caption">{{ formatUserGameDate(ug.startDate) }}</td>
                        <td class="text-caption">{{ formatUserGameDate(ug.finishedDate) }}</td>
                        <td class="text-caption text-medium-emphasis">
                          {{ formatLocalDate(ug.createdAt) }}
                        </td>
                        <td class="text-caption text-medium-emphasis">
                          {{ formatLocalDate(ug.updatedAt) }}
                        </td>
                      </tr>
                    </tbody>
                  </v-table>
                </div>
              </Transition>
            </div>
          </template>
        </template>
      </v-card-text>
    </v-card>

    <v-dialog v-model="gameCreateModalOpen" max-width="560" opacity="0.58" scrollable>
      <v-card rounded="xl" variant="flat" color="surface" class="game-edit-dialog-card">
        <v-card-title class="text-h6 px-6 pt-4">建立遊戲紀錄</v-card-title>
        <v-card-text class="game-form-body py-3">
          <form
            id="game-create-form"
            class="d-flex flex-column ga-3"
            @submit.prevent="onGameCreateSubmit"
          >
            <v-autocomplete
              ref="gameCreateAutocompleteRef"
              v-model="gameCreateSelectedGame"
              v-model:search="gameAutocompleteSearch"
              :items="gameAutocompleteItems"
              :loading="gameAutocompleteLoading"
              class="game-create-autocomplete"
              label="遊戲"
              placeholder="輸入至少 2 個字搜尋"
              item-title="name"
              return-object
              clearable
              no-filter
              hide-details="auto"
              hint="輸入遊戲名稱搜尋"
              no-data-text="找不到符合的遊戲"
              persistent-hint
              :menu-props="gameAutocompleteMenuProps"
              @update:menu="onGameAutocompleteMenu"
              @click:clear="clearGameAutocomplete"
              @update:search="onGameAutocompleteSearch"
            >
              <template #item="{ props: itemProps, item }">
                <v-list-item v-bind="itemProps" class="game-create-autocomplete-item">
                  <template #title>
                    <span class="game-create-autocomplete-item__title">
                      {{ gameOf(item).name }}
                    </span>
                  </template>
                  <template #subtitle>
                    <span class="game-create-autocomplete-item__subtitle">
                      ID：{{ gameOf(item).id }}
                    </span>
                  </template>
                  <template v-if="gameOf(item).category" #append>
                    <v-chip
                      size="x-small"
                      variant="tonal"
                      :color="erogsGameCategoryChipColor(gameOf(item).category)"
                      class="flex-shrink-0"
                    >
                      {{ gameOf(item).category }}
                    </v-chip>
                  </template>
                </v-list-item>
              </template>
              <template #selection="{ item }">
                <span class="game-create-selection">
                  <span class="game-create-selection__name">{{ gameOf(item).name }}</span>
                  <v-chip
                    v-if="gameOf(item).category"
                    size="x-small"
                    variant="tonal"
                    :color="erogsGameCategoryChipColor(gameOf(item).category)"
                    class="ms-2 flex-shrink-0"
                  >
                    {{ gameOf(item).category }}
                  </v-chip>
                </span>
              </template>
            </v-autocomplete>

            <div class="game-form-row game-form-options">
              <v-select
                v-model="gameCreateForm.status"
                label="狀態"
                :items="USER_GAME_STATUS_OPTIONS"
                item-title="label"
                item-value="value"
                hide-details="auto"
              />
              <v-switch
                v-model="gameCreateForm.wishListMark"
                class="mt-1"
                label="願望清單"
                color="primary"
                hide-details
                density="compact"
              />
              <v-text-field
                v-model="gameCreateForm.rating"
                v-bind="gameRatingFieldProps"
                :error-messages="gameCreateRating.error"
              />
              <v-switch
                v-model="gameCreateForm.blackListMark"
                class="mt-1"
                label="黑名單"
                color="primary"
                hide-details
                density="compact"
              />
            </div>

            <div class="game-form-row">
              <v-date-input
                v-model="gameCreateDates.startDate"
                label="開始時間"
                prepend-icon=""
                clearable
                hide-details="auto"
              />
              <v-date-input
                v-model="gameCreateDates.finishedDate"
                label="結束時間"
                prepend-icon=""
                clearable
                hide-details="auto"
                :error-messages="gameCreateDateRangeError"
              />
            </div>

            <v-textarea
              v-model="gameCreateForm.comment"
              v-bind="gameCommentFieldProps"
              :error-messages="gameCommentError(gameCreateForm.comment)"
            />
          </form>
        </v-card-text>
        <v-card-actions class="px-4 pb-4">
          <v-spacer />
          <v-btn variant="text" class="text-none" @click="gameCreateModalOpen = false">關閉</v-btn>
          <v-btn
            form="game-create-form"
            color="primary"
            variant="flat"
            type="submit"
            :loading="gameCreateSubmitting"
            :disabled="gameCreateSubmitting || !!gameCreateError"
          >
            確定建立
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="gameEditModalOpen" max-width="560" opacity="0.58" scrollable>
      <v-card rounded="xl" variant="flat" color="surface" class="game-edit-dialog-card">
        <v-card-title class="text-h6 px-6 pt-4">修改遊戲紀錄</v-card-title>
        <v-card-text v-if="tableEditGame" class="game-form-body py-3">
          <form
            id="game-edit-form"
            class="d-flex flex-column ga-3"
            @submit.prevent="onGameEditSubmit"
          >
            <div class="d-flex align-center ga-3 min-w-0">
              <v-img
                :src="gameImage(tableEditGame)"
                width="88"
                max-width="88"
                height="56"
                cover
                rounded="lg"
                :class="[
                  'flex-shrink-0 game-edit-cover',
                  canEditGameCover(tableEditGame) ? 'game-edit-cover--clickable' : '',
                ]"
                :role="canEditGameCover(tableEditGame) ? 'button' : undefined"
                :tabindex="canEditGameCover(tableEditGame) ? 0 : undefined"
                :title="canEditGameCover(tableEditGame) ? '點擊以編輯備選圖' : undefined"
                @click.stop="onPlaceholderCoverClick"
              >
                <template #placeholder>
                  <div class="fill-height game-img-placeholder" />
                </template>
              </v-img>
              <div class="d-flex flex-column ga-2 min-w-0 flex-grow-1">
                <span class="text-body-1 font-weight-medium game-edit-title">{{
                  gameTitle(tableEditGame)
                }}</span>
                <v-chip size="small" variant="tonal" color="info" label class="align-self-start">
                  ID：{{ tableEditGame.gameErogsId }}
                </v-chip>
              </div>
            </div>

            <div class="game-form-row game-form-options">
              <v-select
                v-model="gameEditForm.status"
                label="狀態"
                :items="USER_GAME_STATUS_OPTIONS"
                item-title="label"
                item-value="value"
                hide-details="auto"
              />
              <v-switch
                v-model="gameEditForm.wishListMark"
                class="mt-1"
                label="願望清單"
                color="primary"
                hide-details
                density="compact"
              />
              <v-text-field
                v-model="gameEditForm.rating"
                v-bind="gameRatingFieldProps"
                :error-messages="gameEditRating.error"
              />
              <v-switch
                v-model="gameEditForm.blackListMark"
                class="mt-1"
                label="黑名單"
                color="primary"
                hide-details
                density="compact"
              />
            </div>

            <div class="game-form-row">
              <v-date-input
                v-model="gameEditDates.startDate"
                label="開始時間"
                prepend-icon=""
                clearable
                hide-details="auto"
              />
              <v-date-input
                v-model="gameEditDates.finishedDate"
                label="結束時間"
                prepend-icon=""
                clearable
                hide-details="auto"
                :error-messages="gameEditDateRangeError"
              />
            </div>

            <v-textarea
              v-model="gameEditForm.comment"
              v-bind="gameCommentFieldProps"
              :error-messages="gameCommentError(gameEditForm.comment)"
            />

            <v-divider />

            <div class="d-flex flex-wrap ga-2 text-caption text-medium-emphasis">
              <span>建立：{{ formatLocalDate(tableEditGame.createdAt) }}</span>
              <span>更新：{{ formatLocalDate(tableEditGame.updatedAt) }}</span>
            </div>
          </form>
        </v-card-text>
        <v-card-actions class="px-4 pb-4">
          <v-btn
            icon="mdi-delete-outline"
            variant="text"
            color="error"
            :disabled="gameEditSubmitting || gameDeleteSubmitting"
            aria-label="刪除遊戲紀錄"
            @click="gameDeleteConfirmOpen = true"
          />
          <v-spacer />
          <v-btn
            variant="text"
            class="text-none"
            :disabled="gameDeleteSubmitting"
            @click.stop="closeGameEditModal"
          >
            關閉
          </v-btn>
          <v-btn
            form="game-edit-form"
            color="primary"
            variant="flat"
            type="submit"
            :loading="gameEditSubmitting"
            :disabled="gameEditSubmitting || gameDeleteSubmitting || !!gameEditError"
          >
            確定更新
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="gameBackupModalOpen" max-width="480" opacity="0.58" scroll-strategy="block">
      <v-card rounded="xl" variant="flat" color="surface">
        <v-card-title class="text-h6">備選封面</v-card-title>
        <v-card-text>
          <form class="d-flex flex-column ga-4" @submit.prevent="onGameBackupSubmit">
            <div class="d-flex flex-wrap ga-2 text-body-2">
              <v-chip size="small" variant="tonal" label>Game ID：{{ gameBackupForm.id }}</v-chip>
              <v-chip
                v-if="gameBackupForm.erogsId != null"
                size="small"
                variant="tonal"
                color="info"
                label
              >
                Erogs ID：{{ gameBackupForm.erogsId }}
              </v-chip>
            </div>

            <v-text-field
              v-model="gameBackupForm.imageUrl"
              label="圖片 URL"
              placeholder="https://..."
              :error-messages="gameBackupImageError"
              hide-details="auto"
              autocomplete="off"
            />

            <div>
              <div class="text-caption text-medium-emphasis mb-2">預覽</div>
              <v-img
                :src="gameBackupPreview"
                max-height="280"
                contain
                rounded="lg"
                class="game-backup-preview"
              >
                <template #placeholder>
                  <div class="fill-height game-img-placeholder" />
                </template>
                <template #error>
                  <div
                    class="fill-height d-flex align-center justify-center text-caption text-medium-emphasis"
                  >
                    無法載入圖片
                  </div>
                </template>
              </v-img>
            </div>

            <div class="d-flex flex-wrap ga-2 text-caption text-medium-emphasis">
              <span>更新者：{{ gameBackupForm.updatedUserName || '—' }}</span>
              <span>建立：{{ formatLocalDate(gameBackupForm.createdAt) }}</span>
              <span>更新：{{ formatLocalDate(gameBackupForm.updatedAt) }}</span>
            </div>

            <v-btn
              color="primary"
              type="submit"
              size="large"
              class="text-none align-self-end"
              :loading="gameBackupSubmitting"
              :disabled="gameBackupSubmitting || !!gameBackupImageError"
            >
              儲存備選圖
            </v-btn>
          </form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn
            variant="text"
            class="text-none"
            :disabled="gameBackupSubmitting"
            @click="gameBackupModalOpen = false"
          >
            關閉
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="gameDeleteConfirmOpen" max-width="400" opacity="0.58">
      <v-card rounded="xl" variant="flat" color="surface">
        <v-card-title class="text-subtitle-1 font-weight-bold">確認刪除</v-card-title>
        <v-card-text>
          確定要刪除「<strong class="font-weight-bold">{{
            tableEditGame ? gameTitle(tableEditGame) : ''
          }}</strong
          >」的遊戲紀錄嗎？此操作無法復原。
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn
            variant="text"
            class="text-none"
            :disabled="gameDeleteSubmitting"
            @click="gameDeleteConfirmOpen = false"
          >
            取消
          </v-btn>
          <v-btn
            color="error"
            class="text-none"
            :loading="gameDeleteSubmitting"
            @click="onGameDeleteConfirm"
          >
            刪除
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar v-model="gameEditSnackbar" :color="gameEditSnackbarColor" :timeout="3000">
      {{ gameEditSnackbarText }}
    </v-snackbar>
  </v-container>
</template>

<script setup lang="ts">
import { authErrorMessage } from '~/composables/useAuth';
import { apiErrorUserMessage, logApiError } from '~/utils/apiError';
import { imageUrlError } from '~/utils/avatarUrl';
import { erogsGameCategoryChipColor } from '~/utils/erogsGameCategory';
import { unwrapErogsAutocompleteItem } from '~/utils/erogsGameAutocompleteItem';
import {
  GAME_COMMENT_LIMIT,
  gameCommentError,
  gameCommentLength,
  gameCommentPayload,
} from '~/utils/gameComment';
import { parseGameRating } from '~/utils/gameRating';
import {
  USER_GAME_STATUS,
  USER_GAME_STATUS_LABELS,
  USER_GAME_STATUS_OPTIONS,
  userGameStatusColor,
  userGameStatusLabel,
  userGameStatusThemeStyle,
} from '~/utils/userGameStatus';
import { formatUserGameDate, parseUserGameDate, toUserGameDatePayload } from '~/utils/userGameDate';
import { useDisplay } from 'vuetify';
import type {
  ApiResponse,
  FetchErrorLike,
  GetUserGameDto,
  UpdateUserGameBody,
  CreateUserGameBody,
  UserGameDto,
} from '~/types/user-api';
import type { ErogsGameAutocompleteItem } from '~/types/game-erogs-api';
import type { GameItem } from '~/types/kurohelper-api';

useSeoMeta({ robots: 'noindex, nofollow, noarchive' });

const gameOf = unwrapErogsAutocompleteItem;

const PLACEHOLDER_IMAGE_URL = 'https://cdn.kurohelper.com/docs/neneGIF.gif';

type GameViewMode = 'card' | 'table';
type TableSortKey = 'rating' | 'startDate' | 'finishedDate' | 'createdAt' | 'updatedAt';
type TableSortDir = 'asc' | 'desc';

const tableSortColumns: { key: TableSortKey; label: string }[] = [
  { key: 'rating', label: '評分' },
  { key: 'startDate', label: '開始時間' },
  { key: 'finishedDate', label: '結束時間' },
  { key: 'createdAt', label: '建立' },
  { key: 'updatedAt', label: '更新' },
];

const gameViewMode = ref<GameViewMode>('card');
const tableReady = ref(false);
const tableSortKey = ref<TableSortKey | null>(null);
const tableSortDir = ref<TableSortDir>('desc');
const tableEditUnlocked = ref(false);
const gameCreateModalOpen = ref(false);
const gameEditModalOpen = ref(false);
const tableEditGame = ref<UserGameDto | null>(null);
const gameEditSnackbar = ref(false);
const gameEditSnackbarText = ref('');
const gameEditSnackbarColor = ref<'success' | 'info' | 'error'>('info');
const gameEditSubmitting = ref(false);
const gameDeleteSubmitting = ref(false);
const gameDeleteConfirmOpen = ref(false);
const gameCreateSubmitting = ref(false);
const gameBackupModalOpen = ref(false);
const gameBackupEnsuring = ref(false);
const gameBackupSubmitting = ref(false);
const gameImageFallbackByErogsId = ref<Record<number, string>>({});

type GameBackupForm = {
  id: number;
  erogsId: number | null;
  imageUrl: string;
  updatedUserName: string;
  createdAt: string;
  updatedAt: string;
};

const emptyGameBackupForm = (): GameBackupForm => ({
  id: 0,
  erogsId: null,
  imageUrl: '',
  updatedUserName: '',
  createdAt: '',
  updatedAt: '',
});

const gameBackupForm = reactive<GameBackupForm>(emptyGameBackupForm());
const gameBackupImageError = computed(() => imageUrlError(gameBackupForm.imageUrl));
const gameBackupPreview = computed(() => {
  if (gameBackupImageError.value) return PLACEHOLDER_IMAGE_URL;
  return gameBackupForm.imageUrl.trim() || PLACEHOLDER_IMAGE_URL;
});

type EditUserGameForm = Omit<UpdateUserGameBody, 'rating'> & {
  rating: string | null;
};

type CreateUserGameForm = EditUserGameForm & {
  gameErogsId: number | null;
};

const emptyGameEditForm = (): EditUserGameForm => ({
  status: USER_GAME_STATUS.NONE,
  wishListMark: false,
  blackListMark: false,
  startDate: null,
  finishedDate: null,
  rating: null,
  comment: '',
});

const emptyGameCreateForm = (): CreateUserGameForm => ({
  gameErogsId: null,
  ...emptyGameEditForm(),
});

const gameEditForm = reactive<EditUserGameForm>(emptyGameEditForm());
const gameCreateForm = reactive<CreateUserGameForm>(emptyGameCreateForm());
const gameCreateSelectedGame = ref<ErogsGameAutocompleteItem | null>(null);
const gameAutocompleteSearch = ref('');
const gameCreateAutocompleteRef = ref<{ $el: HTMLElement } | null>(null);
const gameAutocompleteMenuWidth = ref<number | undefined>(undefined);
const {
  items: gameAutocompleteItems,
  loading: gameAutocompleteLoading,
  search: onGameAutocompleteSearch,
  reset: resetGameAutocomplete,
} = useErogsGameAutocomplete();

function syncGameAutocompleteMenuWidth() {
  const root = gameCreateAutocompleteRef.value?.$el;
  const field = root?.querySelector('.v-field');
  if (field instanceof HTMLElement && field.offsetWidth > 0) {
    gameAutocompleteMenuWidth.value = field.offsetWidth;
  }
}

function onGameAutocompleteMenu(open: boolean) {
  if (!open) return;
  nextTick(() => {
    syncGameAutocompleteMenuWidth();
  });
}

const gameAutocompleteMenuProps = computed(() => {
  const width = gameAutocompleteMenuWidth.value;
  return {
    contentClass: 'v-select__content game-create-autocomplete-menu',
    ...(width ? { maxWidth: width, minWidth: width, width } : {}),
  };
});

function clearGameAutocomplete() {
  gameCreateSelectedGame.value = null;
  gameAutocompleteSearch.value = '';
  resetGameAutocomplete();
}

watch(gameCreateSelectedGame, (game, prev) => {
  gameCreateForm.gameErogsId = game?.id ?? null;
  if (prev && !game) {
    gameAutocompleteSearch.value = '';
    resetGameAutocomplete();
  }
});

type DateRangeForm = Pick<UpdateUserGameBody, 'startDate' | 'finishedDate'>;

const dateAdapter = useDate();

function bindIsoDateField(form: DateRangeForm, key: keyof DateRangeForm) {
  return computed({
    get(): Date | null {
      const dateOnly = parseUserGameDate(form[key]);
      if (!dateOnly) return null;
      const [y, m, d] = dateOnly.split('-').map(Number);
      // 用「日曆日」建本地 Date，只給 date picker 顯示，不做時區換算
      const date = new Date(y!, m! - 1, d!);
      return dateAdapter.isValid(date) ? date : null;
    },
    set(value: Date | null) {
      if (!value || !dateAdapter.isValid(value)) {
        form[key] = null;
        return;
      }
      // 取使用者選到的日曆日，固定寫成 UTC 午夜（不受瀏覽器時區影響）
      const y = value.getFullYear();
      const m = String(value.getMonth() + 1).padStart(2, '0');
      const d = String(value.getDate()).padStart(2, '0');
      form[key] = toUserGameDatePayload(`${y}-${m}-${d}`);
    },
  });
}

function bindIsoDateFields(form: DateRangeForm) {
  return reactive({
    startDate: bindIsoDateField(form, 'startDate'),
    finishedDate: bindIsoDateField(form, 'finishedDate'),
  });
}

const gameEditDates = bindIsoDateFields(gameEditForm);
const gameCreateDates = bindIsoDateFields(gameCreateForm);

function dateRangeError(startDate: string | null, finishedDate: string | null) {
  const start = parseUserGameDate(startDate);
  const end = parseUserGameDate(finishedDate);
  if (!start || !end) return '';
  return start > end ? '開始時間不能超過結束時間' : '';
}

const gameEditDateRangeError = computed(() =>
  dateRangeError(gameEditForm.startDate, gameEditForm.finishedDate),
);

const gameCreateDateRangeError = computed(() =>
  dateRangeError(gameCreateForm.startDate, gameCreateForm.finishedDate),
);

const gameRatingFieldProps = {
  label: '評分（選填）',
  inputmode: 'decimal',
  suffix: '分',
  clearable: true,
  hint: '0～100 分，最多一位小數',
  persistentHint: true,
} as const;

const gameCreateRating = computed(() => parseGameRating(gameCreateForm.rating));
const gameEditRating = computed(() => parseGameRating(gameEditForm.rating));

const gameCommentFieldProps = {
  label: '短評論（選填）',
  rows: 3,
  hint: '顯示於遊戲頁，沿用遊戲紀錄的隱私設定。',
  persistentHint: true,
  counter: GAME_COMMENT_LIMIT,
  counterValue: gameCommentLength,
  persistentCounter: true,
};

const gameEditError = computed(
  () =>
    gameEditDateRangeError.value ||
    gameEditRating.value.error ||
    gameCommentError(gameEditForm.comment),
);
const gameCreateError = computed(
  () =>
    gameCreateDateRangeError.value ||
    gameCreateRating.value.error ||
    gameCommentError(gameCreateForm.comment),
);

const gamePage = ref(0);
const display = useDisplay();

const columns = computed(() => (display.lgAndUp.value ? 4 : 2));
const pageSize = computed(() => columns.value * 2);

const chunk = <T,>(items: T[], size: number) => {
  if (size <= 0) return [];
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
};

// 狀態篩選相關
const statusFilter = ref<number | null>(null);
const nameKeyword = ref('');

const statusFilterOptions: { value: number | null; label: string }[] = [
  { value: null, label: '不篩選' },
  { value: USER_GAME_STATUS.NONE, label: USER_GAME_STATUS_LABELS[USER_GAME_STATUS.NONE] },
  { value: USER_GAME_STATUS.FINISHED, label: USER_GAME_STATUS_LABELS[USER_GAME_STATUS.FINISHED] },
  { value: USER_GAME_STATUS.PLAYING, label: USER_GAME_STATUS_LABELS[USER_GAME_STATUS.PLAYING] },
  { value: USER_GAME_STATUS.STALLED, label: USER_GAME_STATUS_LABELS[USER_GAME_STATUS.STALLED] },
  { value: USER_GAME_STATUS.DROPPED, label: USER_GAME_STATUS_LABELS[USER_GAME_STATUS.DROPPED] },
];

const statusFilterLabel = computed(() => {
  const opt = statusFilterOptions.find((o) => o.value === statusFilter.value);
  return opt!.label;
});

function toggleStatusFilter() {
  const currentIndex = statusFilterOptions.findIndex((o) => o.value === statusFilter.value);
  const nextIndex = (currentIndex + 1) % statusFilterOptions.length;
  statusFilter.value = statusFilterOptions[nextIndex]!.value;
}

const filteredUserGames = computed(() => {
  const keyword = nameKeyword.value.trim().toLocaleLowerCase();
  return userGames.value.filter((ug) => {
    if (statusFilter.value !== null && ug.status !== statusFilter.value) return false;
    if (!keyword) return true;
    return gameTitle(ug).toLocaleLowerCase().includes(keyword);
  });
});

const gamesEmptyMessage = computed(() => {
  const keyword = nameKeyword.value.trim();
  if (keyword && statusFilter.value !== null) {
    return `無符合「${statusFilterLabel.value}」且名稱含「${keyword}」的遊戲資料。`;
  }
  if (keyword) return `無名稱含「${keyword}」的遊戲資料。`;
  if (statusFilter.value !== null) return `無符合「${statusFilterLabel.value}」的遊戲資料。`;
  return '尚無關聯遊戲資料。';
});

watch(nameKeyword, () => {
  gamePage.value = 0;
});

watch(statusFilter, () => {
  gamePage.value = 0;
});

const VIEW_ORDER: Record<GameViewMode, number> = { card: 0, table: 1 };
const slideName = ref<'slide-next' | 'slide-prev'>('slide-next');

watch(gameViewMode, (next, prev) => {
  slideName.value = VIEW_ORDER[next] >= VIEW_ORDER[prev] ? 'slide-next' : 'slide-prev';
  if (next === 'table') tableReady.value = true;
  if (next !== 'table') {
    tableSortKey.value = null;
    tableSortDir.value = 'desc';
  }
});

function toggleTableSort(key: TableSortKey) {
  if (tableSortKey.value === key) {
    tableSortDir.value = tableSortDir.value === 'desc' ? 'asc' : 'desc';
    return;
  }
  tableSortKey.value = key;
  tableSortDir.value = 'desc';
}

function closeGameEditModal() {
  gameDeleteConfirmOpen.value = false;
  gameEditModalOpen.value = false;
  tableEditGame.value = null;
  Object.assign(gameEditForm, emptyGameEditForm());
}

function openGameCreateModal() {
  Object.assign(gameCreateForm, emptyGameCreateForm());
  gameCreateSelectedGame.value = null;
  gameAutocompleteSearch.value = '';
  gameAutocompleteMenuWidth.value = undefined;
  resetGameAutocomplete();
  gameCreateModalOpen.value = true;
  nextTick(() => {
    syncGameAutocompleteMenuWidth();
  });
}

function closeGameCreateModal() {
  gameCreateModalOpen.value = false;
  gameCreateSelectedGame.value = null;
  gameAutocompleteSearch.value = '';
  resetGameAutocomplete();
  Object.assign(gameCreateForm, emptyGameCreateForm());
}

const onGameCreateSubmit = async () => {
  if (gameCreateError.value) {
    showGameEditSnackbar(gameCreateError.value, 'error');
    return;
  }
  const selectedGame = gameCreateSelectedGame.value;
  if (!selectedGame?.id) {
    showGameEditSnackbar('請選擇遊戲', 'error');
    return;
  }

  const body: CreateUserGameBody = {
    gameErogsId: selectedGame.id,
    status: gameCreateForm.status,
    wishListMark: gameCreateForm.wishListMark,
    blackListMark: gameCreateForm.blackListMark,
    startDate: toUserGameDatePayload(gameCreateForm.startDate),
    finishedDate: toUserGameDatePayload(gameCreateForm.finishedDate),
    rating: gameCreateRating.value.score,
    comment: gameCommentPayload(gameCreateForm.comment),
  };

  gameCreateSubmitting.value = true;
  try {
    await $fetch<ApiResponse<UserGameDto>>(`/api/user/${encodeURIComponent(idParam.value)}/game`, {
      method: 'POST',
      body,
    });
    await refreshGames();
    closeGameCreateModal();
    showGameEditSnackbar('遊戲紀錄已建立', 'success');
  } catch (err) {
    logApiError(err);
    showGameEditSnackbar(authErrorMessage(err, '建立失敗，請稍後再試'), 'error');
  } finally {
    gameCreateSubmitting.value = false;
  }
};

function fillGameEditForm(ug: UserGameDto) {
  gameEditForm.status = ug.status;
  gameEditForm.wishListMark = ug.wishListMark;
  gameEditForm.blackListMark = ug.blackListMark;
  gameEditForm.startDate = toUserGameDatePayload(ug.startDate);
  gameEditForm.finishedDate = toUserGameDatePayload(ug.finishedDate);
  gameEditForm.rating = ug.rating?.toString() ?? null;
  gameEditForm.comment = ug.comment;
}

function showGameEditSnackbar(text: string, color: 'success' | 'info' | 'error' = 'info') {
  gameEditSnackbarText.value = text;
  gameEditSnackbarColor.value = color;
  gameEditSnackbar.value = true;
}

function toggleTableEdit() {
  tableEditUnlocked.value = !tableEditUnlocked.value;
  if (!tableEditUnlocked.value) closeGameEditModal();
}

function onGameEditClick(ug: UserGameDto) {
  if (!tableEditUnlocked.value) return;
  tableEditGame.value = ug;
  fillGameEditForm(ug);
  gameEditModalOpen.value = true;
}

function fillGameBackupForm(item: GameItem) {
  gameBackupForm.id = item.id;
  gameBackupForm.erogsId = item.erogsId;
  gameBackupForm.imageUrl = item.imageUrl ?? '';
  gameBackupForm.updatedUserName = item.updatedUserName ?? '';
  gameBackupForm.createdAt = item.createdAt;
  gameBackupForm.updatedAt = item.updatedAt;
}

function setGameImageFallback(erogsId: number, imageUrl: string) {
  const url = imageUrl.trim();
  if (!url) return;
  gameImageFallbackByErogsId.value[erogsId] = url;
}

function clearGameImageFallback(erogsId: number) {
  gameImageFallbackByErogsId.value[erogsId] = '';
}

function canEditGameCover(ug: UserGameDto) {
  // API：imageFromGame=true 表示封面走 games 路徑（erogs 無圖）
  if (ug.gameErogs?.imageFromGame) return true;
  // ensure／更新後、尚未 refresh 時的本地 fallback
  return !!gameImageFallbackByErogsId.value[ug.gameErogsId]?.trim();
}

async function onPlaceholderCoverClick() {
  const ug = tableEditGame.value;
  if (!ug || !canEditGameCover(ug) || gameBackupEnsuring.value) return;

  gameBackupEnsuring.value = true;
  try {
    const res = await $fetch<ApiResponse<GameItem>>('/api/kurohelper/game/ensure', {
      method: 'POST',
      body: { erogsId: ug.gameErogsId },
    });
    if (!res.data) {
      showGameEditSnackbar(res.message || '查詢備選圖失敗，請稍後再試', 'error');
      return;
    }
    fillGameBackupForm(res.data);
    if (res.data.erogsId != null) {
      setGameImageFallback(res.data.erogsId, res.data.imageUrl);
    } else {
      setGameImageFallback(ug.gameErogsId, res.data.imageUrl);
    }
    gameBackupModalOpen.value = true;
  } catch (err) {
    logApiError(err);
    showGameEditSnackbar(authErrorMessage(err, '查詢備選圖失敗，請稍後再試'), 'error');
  } finally {
    gameBackupEnsuring.value = false;
  }
}

async function onGameBackupSubmit() {
  if (!gameBackupForm.id || gameBackupSubmitting.value || gameBackupImageError.value) return;

  gameBackupSubmitting.value = true;
  try {
    const res = await $fetch<ApiResponse<GameItem>>(
      `/api/kurohelper/game/${encodeURIComponent(String(gameBackupForm.id))}`,
      {
        method: 'PUT',
        body: { imageUrl: gameBackupForm.imageUrl.trim() },
      },
    );
    if (!res.data) {
      showGameEditSnackbar(res.message || '更新備選圖失敗，請稍後再試', 'error');
      return;
    }
    fillGameBackupForm(res.data);
    const erogsId = res.data.erogsId ?? tableEditGame.value?.gameErogsId;
    if (erogsId != null) {
      const url = res.data.imageUrl.trim();
      if (url) {
        setGameImageFallback(erogsId, url);
      } else {
        clearGameImageFallback(erogsId);
      }
    }
    gameBackupModalOpen.value = false;
    showGameEditSnackbar('備選圖已更新', 'success');
  } catch (err) {
    logApiError(err);
    showGameEditSnackbar(authErrorMessage(err, '更新備選圖失敗，請稍後再試'), 'error');
  } finally {
    gameBackupSubmitting.value = false;
  }
}

const onGameEditSubmit = async () => {
  const game = tableEditGame.value;
  if (!game) return;
  if (gameEditError.value) {
    showGameEditSnackbar(gameEditError.value, 'error');
    return;
  }

  const body: UpdateUserGameBody = {
    status: gameEditForm.status,
    wishListMark: gameEditForm.wishListMark,
    blackListMark: gameEditForm.blackListMark,
    startDate: toUserGameDatePayload(gameEditForm.startDate),
    finishedDate: toUserGameDatePayload(gameEditForm.finishedDate),
    rating: gameEditRating.value.score,
    comment: gameCommentPayload(gameEditForm.comment),
  };

  gameEditSubmitting.value = true;
  try {
    await $fetch<ApiResponse<UserGameDto>>(
      `/api/user/${encodeURIComponent(idParam.value)}/game/${encodeURIComponent(String(game.gameErogsId))}`,
      { method: 'PUT', body },
    );
    await refreshGames();
    gameEditModalOpen.value = false;
    showGameEditSnackbar('遊戲紀錄已更新', 'success');
  } catch (err) {
    logApiError(err);
    showGameEditSnackbar(authErrorMessage(err, '更新失敗，請稍後再試'), 'error');
  } finally {
    gameEditSubmitting.value = false;
  }
};

async function onGameDeleteConfirm() {
  const game = tableEditGame.value;
  if (!game || gameDeleteSubmitting.value) return;

  gameDeleteSubmitting.value = true;
  try {
    await $fetch<ApiResponse<null>>(
      `/api/user/${encodeURIComponent(idParam.value)}/game/${encodeURIComponent(String(game.gameErogsId))}`,
      { method: 'DELETE' },
    );
    gameDeleteConfirmOpen.value = false;
    closeGameEditModal();
    await refreshGames();
    showGameEditSnackbar('遊戲紀錄已刪除', 'success');
  } catch (err) {
    logApiError(err);
    showGameEditSnackbar(authErrorMessage(err, '刪除失敗，請稍後再試'), 'error');
  } finally {
    gameDeleteSubmitting.value = false;
  }
}

watch(gameEditModalOpen, (open) => {
  if (!open) {
    gameDeleteConfirmOpen.value = false;
    gameBackupModalOpen.value = false;
    tableEditGame.value = null;
    Object.assign(gameEditForm, emptyGameEditForm());
    Object.assign(gameBackupForm, emptyGameBackupForm());
  }
});

watch(gameBackupModalOpen, (open) => {
  if (!open) {
    Object.assign(gameBackupForm, emptyGameBackupForm());
  }
});

watch(gameCreateModalOpen, (open) => {
  if (!open) {
    gameCreateSelectedGame.value = null;
    gameAutocompleteSearch.value = '';
    resetGameAutocomplete();
    Object.assign(gameCreateForm, emptyGameCreateForm());
  }
});

const { idParam, authUser, syncAuth, canEditProfile } = useUserProfileAccess();
await syncAuth();

const emptyApiResponse = <T,>(data: T): ApiResponse<T> => ({
  message: '',
  data,
});

const {
  data: gamesResponse,
  pending: gamesPending,
  error: gamesError,
  status: gamesStatus,
  refresh: refreshGames,
} = useFetch<ApiResponse<GetUserGameDto>, FetchErrorLike>(
  () => `/api/user/${encodeURIComponent(idParam.value)}/game`,
  {
    watch: [idParam, () => authUser.value?.id],
    server: false,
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

watch(gamesError, (err) => {
  if (err) logApiError(err);
});

const gamesFailed = computed(() => gamesStatus.value === 'error');

/** 僅初次載入顯示全頁 spinner，refresh 時保留畫面 */
const gamesInitialLoading = computed(
  () => gamesPending.value && (gamesResponse.value?.data.user.id ?? 0) === 0,
);

const gamesErrorMessage = computed(() =>
  gamesError.value ? apiErrorUserMessage(gamesError.value) : '請稍後再試。',
);

const userGames = computed(() =>
  gamesFailed.value ? [] : (gamesResponse.value?.data.games ?? []),
);

function parseSortTime(input?: string | null): number | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed || trimmed === '—') return null;
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  const date = dateOnlyMatch
    ? new Date(Number(dateOnlyMatch[1]), Number(dateOnlyMatch[2]) - 1, Number(dateOnlyMatch[3]))
    : new Date(trimmed);
  const time = date.getTime();
  return Number.isNaN(time) ? null : time;
}

function getTableSortValue(ug: UserGameDto, key: TableSortKey): number | null {
  switch (key) {
    case 'rating':
      return ug.rating;
    case 'startDate':
      return parseSortTime(ug.startDate);
    case 'finishedDate':
      return parseSortTime(ug.finishedDate);
    case 'createdAt':
      return parseSortTime(ug.createdAt);
    case 'updatedAt':
      return parseSortTime(ug.updatedAt);
  }
}

const tableUserGames = computed(() => {
  const games = filteredUserGames.value;
  const key = tableSortKey.value;
  if (!key) return games;

  const dir = tableSortDir.value;
  return [...games].sort((a, b) => {
    const ta = getTableSortValue(a, key);
    const tb = getTableSortValue(b, key);
    if (ta === null && tb === null) return 0;
    if (ta === null) return 1;
    if (tb === null) return -1;
    return dir === 'asc' ? ta - tb : tb - ta;
  });
});

const gamePages = computed(() => chunk(filteredUserGames.value, pageSize.value));

watch(idParam, () => {
  gamePage.value = 0;
});

watch(gamePages, (pages) => {
  if (gamePage.value > Math.max(0, pages.length - 1)) gamePage.value = 0;
});

const user = computed(() => {
  const profile = gamesResponse.value?.data.user;
  return {
    id: profile?.id ?? 0,
    nickName: profile?.nickName?.trim() || `使用者 #${idParam.value}`,
    userName: profile?.userName?.trim() || '',
    discordId: profile?.discordId?.trim() || '',
    avatar: profile?.avatar?.trim() || '',
    description: profile?.description?.trim() || '',
    privateGameData: profile?.privateGameData ?? false,
    role: profile?.role ?? 0,
    createdAt: profile?.createdAt || '—',
    updatedAt: profile?.updatedAt || '—',
  };
});

const showPrivateGamesLock = computed(() => user.value.privateGameData && !canEditProfile.value);

const initials = computed(() => {
  const n = user.value.nickName.trim();
  return n ? n.slice(0, 1).toUpperCase() : '?';
});

function gameImage(ug: UserGameDto) {
  const image = ug.gameErogs?.image?.trim();
  if (image) return image;
  const fallback = gameImageFallbackByErogsId.value[ug.gameErogsId]?.trim();
  if (fallback) return fallback;
  return PLACEHOLDER_IMAGE_URL;
}

function gameTitle(ug: UserGameDto) {
  const name = ug.gameErogs?.name?.trim();
  return name || `Erogs #${ug.gameErogsId}`;
}

function gameMarks(ug: UserGameDto) {
  const marks: string[] = [];
  if (ug.wishListMark) marks.push('❤️');
  if (ug.blackListMark) marks.push('🚫');
  return marks.join(' ');
}

// 建立／更新時間：轉成瀏覽器本地日期
function formatLocalDate(input?: string | null) {
  if (!input || input === '—') return '—';
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return input.trim();
  return date.toLocaleDateString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}
</script>

<style scoped>
.game-toolbar__left {
  flex: 1 1 auto;
}

.game-toolbar__right {
  flex: 0 1 auto;
  margin-left: auto;
}

.status-filter-chip-slot {
  display: inline-flex;
  align-items: center;
  min-width: 5.75rem;
  min-height: 24px;
}

.game-name-filter {
  width: min(220px, 100%);
  flex: 0 1 220px;
  max-width: 220px;
}

.game-name-filter :deep(.v-field) {
  min-height: 32px !important;
}

.game-name-filter :deep(.v-field__input) {
  min-height: 32px !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
}

.game-view-stack {
  position: relative;
  overflow: hidden;
  contain: layout paint style;
}

.game-view-layer {
  width: 100%;
}

.game-table-panel {
  overflow-x: auto;
}

.game-table-sort-btn {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 0;
  border: none;
  background: transparent;
  font: inherit;
  font-weight: inherit;
  color: inherit;
  cursor: pointer;
  white-space: nowrap;
}

.game-table-sort-btn:hover .game-table-sort-icon {
  color: rgb(var(--v-theme-primary));
}

.game-table-sort-icon {
  color: rgba(var(--v-theme-on-surface), 0.45);
  transition:
    color 0.15s ease,
    transform 0.15s ease;
}

.game-table-sort-icon--active {
  color: rgb(var(--v-theme-primary));
}

.game-table-sort-icon--asc {
  transform: rotate(180deg);
}

.table-edit-action {
  overflow: hidden;
}

.table-edit-btn {
  transition:
    background-color 0.2s ease,
    color 0.2s ease;
}

.game-table .game-table-row {
  transition:
    background-color 0.18s ease,
    box-shadow 0.18s ease;
}

.game-table-row--clickable {
  cursor: pointer;
}

.game-table-row--clickable:hover {
  background: rgba(var(--v-theme-primary), 0.1);
  box-shadow:
    inset 0 0 0 1px rgba(var(--v-theme-primary), 0.45),
    0 0 18px rgba(var(--v-theme-primary), 0.28);
}

.game-img-placeholder {
  background: rgba(var(--v-theme-on-surface), 0.06);
}

.game-backup-preview {
  min-height: 120px;
  background: rgba(var(--v-theme-on-surface), 0.04);
}

/* 左右滑動切換：往後（卡片→表格）新內容自右側進、舊內容往左離開 */
.slide-next-enter-active,
.slide-next-leave-active,
.slide-prev-enter-active,
.slide-prev-leave-active {
  transition:
    opacity 0.26s cubic-bezier(0.4, 0, 0.2, 1),
    transform 0.26s cubic-bezier(0.4, 0, 0.2, 1);
  will-change: opacity, transform;
}

.slide-next-leave-active,
.slide-prev-leave-active {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
}

.slide-next-enter-from {
  opacity: 0;
  transform: translateX(32px);
}

.slide-next-leave-to {
  opacity: 0;
  transform: translateX(-32px);
}

.slide-prev-enter-from {
  opacity: 0;
  transform: translateX(-32px);
}

.slide-prev-leave-to {
  opacity: 0;
  transform: translateX(32px);
}

.game-grid {
  display: grid;
  grid-auto-rows: 1fr;
  gap: 16px;
  align-items: stretch;
}

.carousel-window {
  overflow: hidden;
}

.game-card {
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  transition:
    box-shadow 0.2s ease,
    transform 0.2s ease,
    border-color 0.2s ease;
  height: 100%;
}

.game-card:hover {
  box-shadow: 0 10px 32px rgba(0, 0, 0, 0.14) !important;
  transform: translateY(-2px);
}

.game-card--editable {
  cursor: pointer;
}

.game-card--editable:hover {
  background: rgba(var(--v-theme-primary), 0.1) !important;
  border-color: rgba(var(--v-theme-primary), 0.45) !important;
  box-shadow:
    inset 0 0 0 1px rgba(var(--v-theme-primary), 0.45),
    0 0 18px rgba(var(--v-theme-primary), 0.28),
    0 10px 32px rgba(0, 0, 0, 0.14) !important;
  transform: translateY(-2px);
}

.game-card--status {
  border-color: rgba(var(--status-rgb), 0.55) !important;
  background: rgba(var(--status-rgb), 0.1);
}

.game-title {
  overflow: hidden;
}

.game-title-text {
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.game-name-td {
  max-width: 0;
  width: 38%;
}

.game-name-cell {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 8px;
  min-width: 0;
}

.game-name-cell__marks {
  flex-shrink: 0;
}

.game-name-cell__title {
  min-width: 0;
  flex: 1 1 auto;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.game-meta {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.game-meta-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  font-size: 0.8125rem;
}

.game-meta-label {
  flex-shrink: 0;
  color: rgba(var(--v-theme-on-surface), 0.7);
  font-weight: 600;
}

.game-meta-value {
  text-align: right;
  word-break: break-word;
}

.empty-state {
  border-style: dashed;
}

.game-form-body {
  scrollbar-width: none;
}

.game-form-body::-webkit-scrollbar {
  display: none;
}

.game-form-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr));
  align-items: start;
  gap: 16px;
}

.game-form-options {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  row-gap: 12px;
}

@media (max-width: 389px) {
  .game-form-options {
    grid-template-columns: 1fr;
  }
}

.game-edit-title {
  word-break: break-word;
}

.game-edit-cover {
  border: 1px solid rgba(var(--v-theme-outline), 0.55);
  overflow: hidden;
}

.game-edit-cover--clickable {
  cursor: pointer;
  transition:
    box-shadow 0.2s ease,
    outline-color 0.2s ease;
}

.game-edit-cover--clickable:hover {
  outline: 2px solid rgba(var(--v-theme-primary), 0.65);
  outline-offset: 2px;
  box-shadow:
    0 0 0 4px rgba(var(--v-theme-primary), 0.18),
    0 0 18px 4px rgba(var(--v-theme-primary), 0.35);
}

.game-create-autocomplete :deep(.v-field__input) {
  flex-wrap: nowrap;
  overflow: hidden;
}

.game-create-autocomplete :deep(.v-autocomplete__selection) {
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
}

.game-create-selection {
  display: inline-flex;
  align-items: center;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
}

.game-create-selection__name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>

<style>
.game-edit-dialog-card.v-card {
  background-color: rgb(var(--v-theme-surface)) !important;
  border: 1px solid rgb(var(--v-theme-outline));
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45) !important;
}

.v-theme--light .game-edit-dialog-card.v-card {
  border-color: rgba(var(--v-theme-outline), 0.85);
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.18) !important;
}

.game-create-autocomplete-menu.v-overlay__content {
  overflow: hidden;
  box-sizing: border-box;
}

.game-create-autocomplete-menu .v-virtual-scroll,
.game-create-autocomplete-menu .v-list {
  width: 100%;
  max-width: 100%;
}

.game-create-autocomplete-menu .v-list-item {
  max-width: 100%;
}

.game-create-autocomplete-menu .v-list-item__content {
  min-width: 0 !important;
  overflow: hidden;
}

.game-create-autocomplete-menu .game-create-autocomplete-item__title,
.game-create-autocomplete-menu .game-create-autocomplete-item__subtitle {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
