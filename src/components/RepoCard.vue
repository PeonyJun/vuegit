<script setup lang="ts">
import { computed } from 'vue'
import type { GithubRepo } from '@/types'
import { getProxiedUrl } from '@/utils/proxy'
import { formatTime } from '@/utils/format'
import { getLanguageColor } from '@/utils/languageColors'

const props = defineProps<{
  repo: GithubRepo
  title?: string
  proxySettings?: { contentProxyPrefix: string; proxyGlobalEnable: boolean }
  clickable?: boolean
}>()

const emit = defineEmits<{
  (e: 'click'): void
}>()

const avatar = computed(() => getProxiedUrl(props.repo.owner.avatar_url, props.proxySettings as any))
const langColor = computed(() => getLanguageColor(props.repo.language))

const stars = computed(() => formatCount(props.repo.stargazers_count))
const forks = computed(() => formatCount(props.repo.forks_count))

function formatCount(n: number | undefined): string {
  if (!n) return '0'
  if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B'
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
  if (n >= 1e4) return (n / 1e3).toFixed(1) + 'k'
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'k'
  return String(n)
}
</script>

<template>
  <div class="rc" :class="{ 'is-clickable': clickable }" @click="emit('click')">
    <img class="rc-avatar" :src="avatar" loading="lazy" :alt="repo.name" />

    <div class="rc-body">
      <div class="rc-title">
        <span class="rc-name ellipsis">{{ props.title ?? props.repo.name }}</span>
        <slot name="title-badges" />
      </div>

      <div v-if="repo.description" class="rc-desc">{{ repo.description }}</div>

      <div class="rc-meta">
        <span v-if="repo.language" class="rc-lang">
          <i class="lang-dot" :style="{ background: langColor }" />
          {{ repo.language }}
        </span>
        <span class="rc-stat">
          <van-icon name="star" class="star-ic" />
          {{ stars }}
        </span>
        <span class="rc-stat">
          <van-icon name="branch" />
          {{ forks }}
        </span>
        <span class="rc-time">
          <van-icon name="clock-o" />
          {{ formatTime(repo.updated_at) }}
        </span>
      </div>
    </div>

    <slot name="right" />
    <van-icon v-if="clickable" name="arrow" class="rc-arrow" />
  </div>
</template>

<style scoped>
.rc {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 12px;
  background: var(--app-card-bg);
  border-radius: 12px;
  border: 1px solid var(--app-divider);
}
.is-clickable:active {
  background: var(--app-bg);
}
.rc-avatar {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  object-fit: cover;
  background: var(--gh-avatar-bg);
  flex-shrink: 0;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.rc-body {
  flex: 1;
  min-width: 0;
}
.rc-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 15px;
  font-weight: 600;
  color: var(--app-text);
  line-height: 1.35;
}
.rc-name {
  max-width: 72%;
}
.rc-desc {
  font-size: 13px;
  color: var(--app-text-sub);
  margin-top: 3px;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.rc-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px 14px;
  margin-top: 8px;
  font-size: 12px;
  color: var(--app-text-sub);
}
.rc-lang {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.lang-dot {
  width: 16px;
  height: 16px;
  border-radius: 4px;
  background: var(--gh-avatar-bg);
  flex-shrink: 0;
}
.rc-stat {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.star-ic {
  color: var(--app-warning);
}
.rc-time {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.rc-arrow {
  color: var(--app-text-sub);
  align-self: center;
}
</style>
