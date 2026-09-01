<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { GH } from '@/api/github'
import { useStore } from '@/stores'
import { getProxiedUrl } from '@/utils/proxy'
import { formatTime, formatSize } from '@/utils/format'
import type { GithubRepo } from '@/types'

const route = useRoute()
const router = useRouter()
const store = useStore()
const owner = String(route.params.owner)
const name = String(route.params.name)
const fullName = `${owner}/${name}`

const repo = ref<GithubRepo | null>(null)
const readme = ref('')
const loadingReadme = ref(true)
const settings = store.state.settings

GH.getRepo(owner, name)
  .then((r) => {
    repo.value = r
  })
  .catch(() => {})

async function loadReadme() {
  try {
    readme.value = await GH.getReadme(owner, name)
  } catch {
    readme.value = '（无 README）'
  } finally {
    loadingReadme.value = false
  }
}
loadReadme()
</script>

<template>
  <div class="page">
    <van-nav-bar title="仓库详情" left-arrow @click-left="router.back()" />

    <div v-if="repo" class="ov-card">
      <van-image round width="64" height="64" :src="getProxiedUrl(repo.owner.avatar_url, settings)" />
      <div class="ov-name">{{ repo.full_name }}</div>
      <div v-if="repo.description" class="ov-desc ellipsis">{{ repo.description }}</div>
      <div class="ov-stats">
        <div class="ov-stat">
          <van-icon name="star-o" />
          <span>{{ repo.stargazers_count }}</span>
        </div>
        <div class="ov-stat">
          <van-icon name="cluster-o" />
          <span>{{ repo.forks_count }}</span>
        </div>
        <div class="ov-stat">
          <van-icon name="eye-o" />
          <span>{{ repo.watchers_count }}</span>
        </div>
      </div>
    </div>

    <div class="sec">
      <div class="section-title">基本信息</div>
      <van-cell-group v-if="repo" inset>
        <van-cell title="语言" :value="repo.language || '无'" />
        <van-cell title="仓库大小" :value="formatSize(repo.size * 1024)" />
        <van-cell title="创建时间" :value="formatTime(repo.created_at)" />
        <van-cell title="最近更新" :value="formatTime(repo.updated_at)" />
        <van-cell title="默认分支" :value="repo.default_branch" />
        <van-cell title="可见性" :value="repo.private ? '私有' : '公开'" />
      </van-cell-group>
    </div>

    <div class="sec">
      <div class="section-title">README</div>
      <div v-if="loadingReadme" class="ov-readme-load">
        <van-loading>加载中...</van-loading>
      </div>
      <pre v-else class="ov-readme-body">{{ readme }}</pre>
    </div>
  </div>
</template>

<style scoped>
.ov-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24px 16px 20px;
  background: var(--app-card-bg);
  border-radius: var(--app-radius-lg);
  border: 1px solid var(--app-divider);
  box-shadow: var(--app-shadow-sm);
}
.ov-name {
  font-size: 18px;
  font-weight: 700;
  color: var(--app-text);
  margin-top: 12px;
}
.ov-desc {
  font-size: 13px;
  color: var(--app-text-sub);
  margin-top: 4px;
  max-width: 100%;
  line-height: 1.5;
}
.ov-stats {
  display: flex;
  gap: 32px;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--app-divider);
  width: 100%;
  justify-content: center;
}
.ov-stat {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 15px;
  font-weight: 600;
  color: var(--app-text);
}
.ov-stat .van-icon {
  color: var(--app-text-sub);
  font-size: 17px;
}
.sec {
  margin-top: 16px;
}
.ov-readme-load {
  padding: 24px;
  display: flex;
  justify-content: center;
  background: var(--app-card-bg);
  border-radius: var(--app-radius-md);
  border: 1px solid var(--app-divider);
}
.ov-readme-body {
  white-space: pre-wrap;
  word-break: break-all;
  font-size: 13px;
  line-height: 1.7;
  color: var(--app-text);
  background: var(--app-card-bg);
  padding: 16px;
  border-radius: var(--app-radius-md);
  border: 1px solid var(--app-divider);
  margin: 0;
}
</style>
