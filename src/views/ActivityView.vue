<script setup lang="ts">
import { ref, computed } from 'vue'
import { showToast } from 'vant'
import { httpGet } from '@/api/client'
import { useStore } from '@/stores'
import TopBarMenu from '@/components/TopBarMenu.vue'
import { formatTime } from '@/utils/format'

const store = useStore()
const login = computed(() => store.activeAccount.value?.login)
const events = ref<any[]>([])
const loading = ref(false)
const finished = ref(false)
const refreshing = ref(false)
const error = ref(false)

function eventVerb(e: any): string {
  switch (e.type) {
    case 'PushEvent': return '推送'
    case 'CreateEvent': return '创建'
    case 'PullRequestEvent': return 'PR'
    case 'IssuesEvent': return 'Issue'
    case 'WatchEvent': return '收藏'
    case 'ForkEvent': return 'Fork'
    case 'DeleteEvent': return '删除'
    case 'StarEvent': return 'Star'
    default: return '动态'
  }
}

const eventText: Record<string, (e: any) => string> = {
  PushEvent: (e) => `推送了 ${e.payload.commits?.length ?? 0} 次提交到 ${e.repo?.name}`,
  CreateEvent: (e) =>
    `创建了${e.payload.ref_type === 'repository' ? '仓库' : `分支 ${e.payload.ref}`}${
      e.repo ? ` (${e.repo?.name})` : ''
    }`,
  PullRequestEvent: (e) =>
    `${e.payload.action} 了 PR ${e.payload.pull_request?.title ?? ''} (${e.repo?.name})`,
  IssuesEvent: (e) =>
    `${e.payload.action} 了 Issue「${e.payload.issue?.title}」(${e.repo?.name})`,
  WatchEvent: (e) => `收藏了仓库 ${e.repo?.name}`,
  ForkEvent: (e) => `Fork 了仓库 ${e.repo?.name}`,
  DeleteEvent: (e) => `删除了 ${e.payload.ref_type} ${e.payload.ref} (${e.repo?.name})`,
  StarEvent: (e) => `给仓库 ${e.repo?.name} 点了 Star`,
}

function describe(e: any): string {
  const fn = eventText[e.type]
  return fn ? fn(e) : `${e.type} (${e.repo?.name ?? ''})`
}

function relativeTime(iso: string): string {
  const t = new Date(iso).getTime()
  if (Number.isNaN(t)) return ''
  const diff = Date.now() - t
  const m = Math.floor(diff / 60000)
  if (m < 1) return '刚刚'
  if (m < 60) return `${m} 分钟前`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} 小时前`
  return formatTime(iso)
}

async function load(refresh = false) {
  const current = login.value
  if (!current) return
  try {
    error.value = false
    if (refresh) events.value = []
    const data = await httpGet<any[]>(`/users/${current}/events/public?per_page=30`)
    events.value = events.value.concat(data)
    finished.value = data.length < 30
  } catch {
    error.value = true
    showToast('加载失败')
  } finally {
    loading.value = false
    refreshing.value = false
  }
}

function onRefresh() {
  load(true)
}
function onLoad() {
  load()
}
</script>

<template>
  <div class="page">
    <TopBarMenu title="动态" />

    <van-pull-refresh v-model="refreshing" @refresh="onRefresh">
      <van-list
        v-model:loading="loading"
        v-model:error="error"
        :finished="finished"
        finished-text="没有更多了"
        error-text="请求失败，点击重试"
        @load="onLoad"
      >
        <div v-if="events.length" class="ev-list">
          <div v-for="(ev, i) in events" :key="ev.id ?? i" class="ev-item">
            <img class="ev-avatar" :src="ev.actor?.avatar_url" loading="lazy" :alt="ev.actor?.login" />
            <div class="ev-body">
              <div class="ev-head">
                <van-tag plain type="primary" class="ev-tag">{{ eventVerb(ev) }}</van-tag>
                <span class="ev-time">{{ relativeTime(ev.created_at) }}</span>
              </div>
              <div class="ev-text">{{ describe(ev) }}</div>
            </div>
          </div>
        </div>

        <van-empty v-else-if="!loading && !error" description="暂无动态" />
      </van-list>
    </van-pull-refresh>
  </div>
</template>

<style scoped>
.ev-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.ev-item {
  display: flex;
  gap: 12px;
  padding: 14px 12px;
  background: var(--app-card-bg);
  border-radius: var(--app-radius-md);
  border: 1px solid var(--app-divider);
}
.ev-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  object-fit: cover;
  background: var(--gh-avatar-bg);
  flex-shrink: 0;
}
.ev-body {
  flex: 1;
  min-width: 0;
}
.ev-head {
  display: flex;
  align-items: center;
  gap: 8px;
}
.ev-tag {
  padding: 0 6px;
}
.ev-time {
  font-size: 12px;
  color: var(--app-text-sub);
  margin-left: auto;
}
.ev-text {
  font-size: 13px;
  line-height: 1.5;
  color: var(--app-text);
  margin-top: 4px;
  word-break: break-word;
}
</style>
