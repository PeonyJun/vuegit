<script setup lang="ts">
import { computed } from 'vue'
import { useStore } from '@/stores'

defineProps<{
  show: boolean
}>()

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void
  (e: 'logout'): void
  (e: 'activity'): void
  (e: 'starred'): void
  (e: 'profile'): void
  (e: 'settings'): void
}>()

const store = useStore()
const activeAccount = computed(() => store.activeAccount.value)
</script>

<template>
  <van-popup
    :show="show"
    position="left"
    :style="{ width: '78%', height: '100%' }"
    @update:show="(v: boolean) => emit('update:show', v)"
  >
    <div class="drawer">
      <!-- 用户信息区 -->
      <div class="drawer-head">
        <van-image
          width="56"
          height="56"
          round
          fit="cover"
          :src="activeAccount?.avatar || ''"
          class="drawer-avatar"
        />
        <div class="drawer-user">
          <div class="drawer-name">{{ activeAccount?.name || activeAccount?.login || '未登录' }}</div>
          <div class="drawer-login">@{{ activeAccount?.login || '—' }}</div>
        </div>
        <div class="drawer-bell" @click="$emit('activity')">
          <van-badge dot>
            <van-icon name="bell" size="20" />
          </van-badge>
        </div>
      </div>

      <!-- 独立入口 -->
      <van-cell-group inset>
        <van-cell title="个人主页" icon="user-o" is-link @click="$emit('profile')" />
        <van-cell title="我的收藏" icon="star-o" is-link @click="$emit('starred')" />
        <van-cell title="我的动态" icon="bell" is-link @click="$emit('activity')" />
        <van-cell title="设置" icon="setting-o" is-link @click="$emit('settings')" />
      </van-cell-group>

      <div class="drawer-foot">
        <div class="drawer-ver">Github Mobile</div>
        <div v-if="store.state.activeAccountId" class="drawer-logout">
          <van-button round block type="danger" plain @click="$emit('logout')">
            退出登录
          </van-button>
        </div>
      </div>
    </div>
  </van-popup>
</template>

<style scoped>
.drawer {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 20px 0 16px;
  background: var(--app-bg-el);
}
.drawer-head {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 4px 20px 22px;
}
.drawer-bell {
  margin-left: auto;
  color: var(--app-text-sub);
  padding: 8px;
}
.drawer-bell:active {
  transform: scale(0.9);
}
.drawer-user {
  min-width: 0;
}
.drawer-name {
  font-size: 18px;
  font-weight: 700;
  color: var(--app-text);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.drawer-login {
  font-size: 13px;
  color: var(--app-text-sub);
  margin-top: 3px;
}
.drawer .van-cell-group {
  margin-top: 4px;
}
.drawer-foot {
  margin-top: auto;
  padding: 20px 16px 0;
}
.drawer-ver {
  font-size: 12px;
  color: var(--app-text-sub);
  text-align: center;
  margin-bottom: 16px;
  letter-spacing: 0.5px;
}
</style>
