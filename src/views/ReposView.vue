<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import {
  showToast,
  showConfirmDialog,
  showDialog,
  showSuccessToast,
} from 'vant'
import { GH } from '@/api/github'
import { useStore } from '@/stores'
import { repoMenuItems, favoriteRepoMenuItems } from '@/composables/useContextMenu'
import { repoZipUrl, triggerDownload } from '@/utils/proxy'
import PromptDialog from '@/components/dialog/PromptDialog.vue'
import RepoSettingsDialog from '@/components/dialog/RepoSettingsDialog.vue'
import BranchesDialog from '@/components/dialog/BranchesDialog.vue'
import TopBarMenu from '@/components/TopBarMenu.vue'
import RepoCard from '@/components/RepoCard.vue'
import type { GithubBranch, GithubRepo } from '@/types'

const props = defineProps<{
  mode?: 'own' | 'starred' | 'other'
  userLogin?: string
}>()

const store = useStore()
const router = useRouter()
const route = useRoute()

const resolvedMode = computed<'own' | 'starred' | 'other'>(
  () => props.mode || ((route.query.mode as 'other') || 'own'),
)
const resolvedUser = computed(
  () => props.userLogin || (route.query.user as string) || '',
)

watch(
  () => [route.query.mode, route.query.user],
  () => {
    if (!props.mode) {
      list.value = []
      page.value = 1
      finished.value = false
      load()
    }
  },
)
const list = ref<GithubRepo[]>([])
const loading = ref(false)
const finished = ref(false)
const refreshing = ref(false)
const error = ref(false)
const page = ref(1)
const PER = 30
const showSheet = ref(false)
const actions = ref<{ name: string; danger?: boolean }[]>([])
const currentRepo = ref<GithubRepo | null>(null)

// 各类弹窗状态
const showPrompt = ref(false)
const showRepoSettings = ref(false)
const showBranches = ref(false)
const branchesList = ref<GithubBranch[]>([])
const pendingBranchesRepo = ref<GithubRepo | null>(null)

// 搜索（本地名称过滤 + @用户/链接跳转；公开搜索在独立"搜索"tab）
const login = computed(() => store.activeAccount.value?.login ?? '')
const pinnedIds = ref<number[]>(loadPinned())

function loadPinned(): number[] {
  try {
    return JSON.parse(localStorage.getItem('pinned_repos') || '[]')
  } catch {
    return []
  }
}
function savePinned() {
  localStorage.setItem('pinned_repos', JSON.stringify(pinnedIds.value))
}

const displayList = computed(() => {
  if (resolvedMode.value === 'own') {
    const sorted = [...list.value].sort(
      (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
    )
    const pinned = sorted.filter((r) => pinnedIds.value.includes(r.id))
    const rest = sorted.filter((r) => !pinnedIds.value.includes(r.id))
    return [...pinned, ...rest]
  }
  return list.value
})

async function fetchPage(per: number, p: number): Promise<GithubRepo[]> {
  if (resolvedMode.value === 'starred') return GH.getStarred(per, p)
  if (resolvedMode.value === 'other' && resolvedUser.value)
    return GH.getUserRepos(resolvedUser.value, per, p)
  return GH.getRepos(per, p, store.state.settings.sortRule)
}

async function load(refresh = false) {
  try {
    error.value = false
    if (refresh) {
      page.value = 1
      list.value = []
    }
    const data = await fetchPage(PER, page.value)
    list.value = list.value.concat(data)
    finished.value = data.length < PER
    page.value += 1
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
  if (!refreshing.value) load()
}

function openRepo(repo: GithubRepo) {
  if (resolvedMode.value === 'own' || resolvedMode.value === 'other') {
    router.push({ name: 'RepoDetail', params: { owner: repo.owner.login, name: repo.name } })
  } else {
    showRepoOverview(repo)
  }
}

// ---- 长按菜单 ----
let pressTimer: ReturnType<typeof setTimeout> | null = null
function onPressStart(repo: GithubRepo) {
  currentRepo.value = repo
  const isStarred = resolvedMode.value === 'starred'
  const menuDefs = isStarred
    ? favoriteRepoMenuItems(repo, login.value, store.state.settings.menuVisibility.favorite)
    : repoMenuItems(repo, login.value, false, store.state.settings.menuVisibility.repo)
  actions.value = menuDefs.map((m) => ({ name: m.text, danger: m.danger ?? false }))
  // 插入置顶态文案
  actions.value = actions.value.map((a) => {
    if (a.name === '置顶 / 取消') {
      return { ...a, name: pinnedIds.value.includes(repo.id) ? '取消置顶' : '置顶' }
    }
    return a
  })
  pressTimer = setTimeout(() => {
    showSheet.value = true
  }, 500)
}
function onPressEnd() {
  if (pressTimer) {
    clearTimeout(pressTimer)
    pressTimer = null
  }
}

async function copyText(t: string) {
  try {
    await navigator.clipboard.writeText(t)
    showToast('已复制')
  } catch {
    showToast('复制失败')
  }
}

async function onAction(item: { name: string; danger?: boolean }) {
  const repo = currentRepo.value
  if (!repo) return
  const name = item.name
  if (name === '置顶') {
    if (!pinnedIds.value.includes(repo.id)) pinnedIds.value.push(repo.id)
    savePinned()
    showToast('已置顶')
  } else if (name === '取消置顶') {
    pinnedIds.value = pinnedIds.value.filter((id) => id !== repo.id)
    savePinned()
    showToast('已取消置顶')
  } else if (name === '复刻仓库') {
    await doFork(repo)
  } else if (name === '所有仓库') {
    router.push({ name: 'Repos', query: { mode: 'other', user: repo.owner.login } })
  } else if (name === '仓库设置') {
    await doRepoSettings(repo)
  } else if (name === '分支管理') {
    await doBranches(repo)
  } else if (name === 'Releases') {
    await doReleases(repo)
  } else if (name === '代理下载') {
    triggerDownload(repoZipUrl(repo.full_name, repo.default_branch, store.state.settings))
    showToast('开始下载仓库压缩包')
  } else if (name === '主站链接') {
    await copyText(`https://${login.value}.github.io/`)
  } else if (name === '网站链接') {
    await copyText(`https://${repo.owner.login}.github.io/${repo.name}/`)
  } else if (name === '域名链接') {
    await copyText(`https://${(repo as any).customDomain}`)
  } else if (name === '仓库链接') {
    await copyText(repo.html_url)
  } else if (name === '仓库详情') {
    showRepoOverview(repo)
  } else if (name === '删除') {
    await doDeleteRepo(repo)
  }
}

// 复刻仓库
function doFork(repo: GithubRepo) {
  currentRepo.value = repo
  showPrompt.value = true
}
async function onForkConfirm(val: string | null) {
  const repo = currentRepo.value
  if (!repo || val == null) return
  const newName = val.trim()
  try {
    showToast('复刻中...')
    await GH.createFork(repo.full_name, newName ? { name: newName } : {})
    showSuccessToast('已发起复刻')
  } catch {
    showToast('复刻失败')
  }
}

// 仓库设置（改名/描述/公开私有）
function doRepoSettings(repo: GithubRepo) {
  currentRepo.value = repo
  showRepoSettings.value = true
}
async function onRepoSettingsConfirm(data: { name?: string; description?: string; private?: boolean } | null) {
  const repo = currentRepo.value
  if (!repo || !data) return
  try {
    showToast('保存中...')
    await GH.updateRepo(repo.full_name, data)
    showSuccessToast('已保存')
  } catch {
    showToast('保存失败')
  }
}

// 分支管理
async function doBranches(repo: GithubRepo) {
  currentRepo.value = repo
  pendingBranchesRepo.value = repo
  try {
    branchesList.value = await GH.getBranches(repo.owner.login, repo.name)
    showBranches.value = true
  } catch {
    showToast('获取分支失败')
  }
}
function onBranchNavigate(branch: string) {
  const repo = currentRepo.value
  if (!repo) return
  router.push({
    name: 'RepoDetail',
    params: { owner: repo.owner.login, name: repo.name },
    query: { branch },
  })
}

// Releases 列表
async function doReleases(repo: GithubRepo) {
  router.push({ name: 'Releases', params: { owner: repo.owner.login, name: repo.name } })
}

// 仓库详情
async function showRepoOverview(repo: GithubRepo) {
  router.push({ name: 'RepoOverview', params: { owner: repo.owner.login, name: repo.name } })
}

// 删除仓库
async function doDeleteRepo(repo: GithubRepo) {
  await showConfirmDialog({
    title: '删除仓库',
    message: `确定删除 ${repo.full_name} ？此操作不可恢复。`,
    confirmButtonText: '删除',
  })
  try {
    showToast('删除中...')
    await GH.deleteRepo(repo.full_name)
    showSuccessToast('已删除')
    onRefresh()
  } catch {
    showToast('删除失败，可能需要 delete_repo 权限')
  }
}
</script>

<template>
  <div class="page">
    <TopBarMenu
      :title="resolvedMode === 'starred' ? '收藏' : resolvedMode === 'other' ? `${resolvedUser} 的仓库` : '我的仓库'"
    >
    </TopBarMenu>

    <van-pull-refresh v-model="refreshing" @refresh="onRefresh">
      <van-list
        v-model:loading="loading"
        v-model:error="error"
        :finished="finished"
        finished-text="没有更多了"
        error-text="请求失败，点击重试"
        @load="onLoad"
      >
        <div v-if="displayList.length" class="list-cards">
          <template v-for="repo in displayList" :key="repo.id">
            <RepoCard
              :repo="repo"
              :proxy-settings="store.state.settings"
              clickable
              @click="openRepo(repo)"
              @touchstart.stop="onPressStart(repo)"
              @touchend="onPressEnd"
              @touchcancel="onPressEnd"
            >
              <template #title-badges>
                <van-icon v-if="pinnedIds.includes(repo.id)" name="flag-o" class="pin-icon" />
                <van-tag v-if="repo.private" type="danger" plain>私有</van-tag>
                <van-tag v-else type="primary" plain>公开</van-tag>
              </template>
            </RepoCard>
          </template>
        </div>
        <van-empty v-else-if="!loading && !error" description="暂无仓库" />
      </van-list>
    </van-pull-refresh>

    <van-action-sheet
      v-model:show="showSheet"
      :actions="actions"
      cancel-text="取消"
      close-on-click-action
      @select="onAction"
    />

    <PromptDialog
      v-model:show="showPrompt"
      title="复刻仓库"
      message="可自定义新仓库名（留空用原名）"
      placeholder="新仓库名"
      @confirm="onForkConfirm"
    />

    <RepoSettingsDialog
      v-model:show="showRepoSettings"
      :repo="currentRepo"
      @confirm="onRepoSettingsConfirm"
    />

    <BranchesDialog
      v-model:show="showBranches"
      :repo="pendingBranchesRepo"
      :branches="branchesList"
      @navigate="onBranchNavigate"
    />
  </div>
</template>

<style scoped>
.list-cards {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.pin-icon {
  color: var(--app-warning);
}
</style>
