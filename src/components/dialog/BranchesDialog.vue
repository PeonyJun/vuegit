<script setup lang="ts">
import { ref, watch } from 'vue'
import { showToast } from 'vant'
import { GH } from '@/api/github'
import type { GithubBranch, GithubRepo } from '@/types'
import PromptDialog from '@/components/dialog/PromptDialog.vue'

const props = defineProps<{
  show: boolean
  repo: GithubRepo | null
  branches: GithubBranch[]
  currentBranch?: string
}>()
const emit = defineEmits<{
  (e: 'update:show', v: boolean): void
  (e: 'navigate', branch: string): void
}>()

const showPrompt = ref(false)

const promptTitle = ref('新建分支')
const promptVal = ref('')
const promptMsg = ref('')

async function createBranch() {
  if (!props.repo) return
  const name = promptVal.value.trim()
  if (!name) {
    showToast('请输入分支名')
    return
  }
  showPrompt.value = false
  try {
    const head = await GH.getRefHead(props.repo.owner.login, props.repo.name, props.repo.default_branch)
    await GH.createBranch(props.repo.owner.login, props.repo.name, {
      ref: `refs/heads/${name}`,
      sha: head.object.sha,
    })
    showToast('分支已创建')
    props.branches.push({ name, protected: false, commit: { sha: head.object.sha, url: '' } })
  } catch {
    showToast('创建失败')
  }
}

function onPromptConfirm(val: string | null) {
  if (val == null) return
  promptVal.value = val
  createBranch()
}
</script>

<template>
  <van-popup :show="show" round position="bottom" class="br-pop">
    <div class="br-dialog">
      <div class="br-head">
        <div>
          <div class="br-title">切换分支</div>
          <div class="br-subtitle">{{ branches.length }} 个分支</div>
        </div>
        <van-button size="small" icon="plus" type="primary" @click="showPrompt = true">
          新建分支
        </van-button>
      </div>

      <div class="br-list">
        <van-cell-group class="br-card">
          <van-cell
            v-for="b in branches"
            :key="b.name"
            :title="b.name"
            icon="cluster-o"
            clickable
            :class="{ 'is-current': b.name === currentBranch }"
            @click="$emit('navigate', b.name); $emit('update:show', false)"
          >
            <template #label>
              <span v-if="b.name === repo?.default_branch" class="branch-badge">默认</span>
              <span v-if="b.protected" class="branch-badge protected">受保护</span>
            </template>
            <template #right-icon>
              <van-icon v-if="b.name === currentBranch" name="success" class="current-icon" />
              <van-icon v-else name="arrow" class="arrow-icon" />
            </template>
          </van-cell>
        </van-cell-group>
        <van-empty v-if="!branches.length" description="暂无分支" />
      </div>

      <div class="br-hint">选择分支后，文件列表会立即切换</div>
    </div>

    <PromptDialog
      v-model:show="showPrompt"
      title="新建分支"
      message="分支将基于默认分支创建"
      placeholder="输入分支名"
      @confirm="onPromptConfirm"
    />
  </van-popup>
</template>

<style scoped>
.br-pop {
  height: 70%;
  padding: 16px;
}
.br-dialog {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.br-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 0 12px;
}
.br-title {
  font-size: 17px;
  font-weight: 600;
  color: var(--app-text);
}
.br-subtitle {
  color: var(--app-text-sub);
  font-size: 12px;
  margin-top: 3px;
}
.br-list {
  flex: 1;
  overflow-y: auto;
}
.br-card {
  border-radius: var(--app-radius-md);
  border: 1px solid var(--app-divider);
  overflow: hidden;
}
.br-card :deep(.van-cell:not(:last-child)::after) {
  border-bottom: 1px solid var(--app-divider);
}
.br-card :deep(.van-cell.is-current) {
  background: color-mix(in srgb, var(--app-accent) 8%, var(--app-card-bg));
}
.br-card :deep(.van-cell__label) {
  display: flex;
  gap: 6px;
  margin-top: 4px;
}
.branch-badge {
  display: inline-flex;
  align-items: center;
  padding: 1px 6px;
  border-radius: 4px;
  color: var(--app-accent);
  background: color-mix(in srgb, var(--app-accent) 12%, transparent);
  font-size: 11px;
}
.branch-badge.protected {
  color: var(--app-warning);
  background: var(--app-warning-soft);
}
.current-icon {
  color: var(--app-accent);
  font-size: 20px;
}
.arrow-icon {
  color: var(--app-text-sub);
}
.br-hint {
  padding: 16px 8px;
  font-size: 12px;
  color: var(--app-text-sub);
  text-align: center;
}
</style>
