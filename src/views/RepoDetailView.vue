<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { GH } from '@/api/github'
import FileBrowser from '@/components/FileBrowser.vue'
import BranchesDialog from '@/components/dialog/BranchesDialog.vue'
import type { GithubBranch, GithubRepo } from '@/types'

const route = useRoute()
const router = useRouter()
const owner = String(route.params.owner)
const name = String(route.params.name)
const fullName = `${owner}/${name}`

const repo = ref<GithubRepo | null>(null)
const branches = ref<GithubBranch[]>([])
const currentBranch = ref(String(route.query.branch || ''))
const showBranches = ref(false)

async function loadInfo() {
  try {
    repo.value = await GH.getRepo(owner, name)
    branches.value = await GH.getBranches(owner, name)
    if (!currentBranch.value && branches.value.length) {
      currentBranch.value = repo.value.default_branch || branches.value[0].name
    }
  } catch {
    /* 仓库信息加载失败，文件浏览器会显示错误 */
  }
}

loadInfo()

const currentBranchInfo = computed(() => branches.value.find((b) => b.name === currentBranch.value))

function switchBranch(branch: string) {
  currentBranch.value = branch
  showBranches.value = false
  router.replace({ query: { ...route.query, branch } })
}
</script>

<template>
  <div class="detail">
    <van-nav-bar :title="repo?.full_name || fullName" left-arrow @click-left="router.back()" />

    <div class="branch-context">
      <div class="branch-copy">
        <div class="branch-label"><van-icon name="cluster-o" /> 当前分支</div>
        <div class="branch-name ellipsis">{{ currentBranch || '加载中...' }}</div>
        <div class="branch-meta">
          <span v-if="currentBranch === repo?.default_branch" class="default-badge">默认分支</span>
          <span v-else-if="currentBranchInfo?.protected" class="protected-badge">受保护</span>
          <span v-if="branches.length">{{ branches.length }} 个分支可用</span>
        </div>
      </div>
      <van-button
        type="primary"
        plain
        size="small"
        icon="exchange"
        :disabled="!branches.length"
        @click="showBranches = true"
      >
        切换
      </van-button>
    </div>

    <FileBrowser v-if="currentBranch" :owner="owner" :name="name" :branch="currentBranch" path="" :repo="repo" />

    <BranchesDialog
      v-model:show="showBranches"
      :repo="repo"
      :branches="branches"
      :current-branch="currentBranch"
      @navigate="switchBranch"
    />
  </div>
</template>

<style scoped>
.detail {
  min-height: 100vh;
  background: var(--app-bg);
}
.branch-context {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 4px 12px 10px;
  padding: 12px;
  background: var(--app-card-bg);
  border: 1px solid var(--app-divider);
  border-radius: var(--app-radius-md);
}
.branch-copy {
  min-width: 0;
}
.branch-label {
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--app-text-sub);
  font-size: 12px;
}
.branch-name {
  margin-top: 3px;
  color: var(--app-text);
  font-size: 16px;
  font-weight: 650;
}
.branch-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 5px;
  color: var(--app-text-sub);
  font-size: 11px;
}
.default-badge,
.protected-badge {
  padding: 2px 6px;
  border-radius: 4px;
  color: var(--app-accent);
  background: color-mix(in srgb, var(--app-accent) 12%, transparent);
}
.protected-badge {
  color: var(--app-warning);
  background: var(--app-warning-soft);
}
</style>
