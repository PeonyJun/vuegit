<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { GH } from '@/api/github'
import { useStore } from '@/stores'
import TopBarMenu from '@/components/TopBarMenu.vue'
import type { GithubUser } from '@/types'

const router = useRouter()
const store = useStore()
const loading = ref(true)
const user = ref<GithubUser | null>(null)
const activeAccount = computed(() => store.activeAccount.value)

const stats = [
  { label: '仓库', key: 'public_repos' },
  { label: '关注', key: 'following' },
  { label: '粉丝', key: 'followers' },
] as const

async function load() {
  loading.value = true
  try {
    user.value = await GH.getUser()
  } finally {
    loading.value = false
  }
}
load()
</script>

<template>
  <div class="page">
    <TopBarMenu title="我的" />

    <div class="profile-card">
      <div class="avatar-ring">
        <van-image class="big-avatar" round :src="user?.avatar_url || activeAccount?.avatar" />
      </div>
      <div class="p-name">{{ user?.name || activeAccount?.name }}</div>
      <div class="p-login">@{{ user?.login || activeAccount?.login }}</div>
      <div v-if="user?.bio" class="p-bio">{{ user.bio }}</div>

      <div class="p-stats">
        <div v-for="s in stats" :key="s.key" class="p-stat">
          <div class="p-stat-num">{{ user?.[s.key] ?? '—' }}</div>
          <div class="p-stat-label">{{ s.label }}</div>
        </div>
      </div>
    </div>

    <van-cell-group inset class="profile-menu">
      <van-cell title="账号管理" icon="user-o" is-link @click="router.push('/accounts')" />
      <van-cell title="主题切换" icon="wap-home-o" is-link @click="store.toggleTheme()">
        <template #value>
          {{ store.state.theme === 'dark' ? '深色' : '浅色' }}
        </template>
      </van-cell>
      <van-cell title="设置" icon="setting-o" is-link @click="router.push('/settings')" />
      <van-cell title="使用帮助" icon="question-o" is-link @click="router.push('/help')" />
      <van-cell title="版本更新" icon="update" is-link @click="router.push('/version')" />
    </van-cell-group>
  </div>
</template>

<style scoped>
.profile-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 18px 16px 16px;
  background: var(--app-card-bg);
  border-radius: var(--app-radius-lg);
  margin-bottom: 8px;
  box-shadow: var(--app-shadow-sm);
  overflow: hidden;
  position: relative;
}
.profile-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--app-accent), transparent);
}
.avatar-ring {
  padding: 3px;
  background: linear-gradient(135deg, var(--app-accent), color-mix(in srgb, var(--app-accent) 55%, #8b5cf6));
  border-radius: 50%;
  margin-bottom: 10px;
}
.big-avatar {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  display: block;
}
.p-name {
  font-size: 18px;
  font-weight: 700;
  color: var(--app-text);
}
.p-login {
  font-size: 13px;
  color: var(--app-text-sub);
  margin-top: 2px;
}
.p-bio {
  font-size: 12px;
  color: var(--app-text-sub);
  margin-top: 8px;
  text-align: center;
  padding: 0 16px;
}
.p-stats {
  display: flex;
  gap: 32px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--app-divider);
  width: 100%;
  justify-content: center;
}
.p-stat {
  text-align: center;
}
.p-stat-num {
  font-size: 16px;
  font-weight: 700;
  color: var(--app-text);
}
.p-stat-label {
  font-size: 12px;
  color: var(--app-text-sub);
  margin-top: 2px;
}
.profile-menu {
  margin-top: 8px;
}
</style>
