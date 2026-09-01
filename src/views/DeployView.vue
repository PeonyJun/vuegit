<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showConfirmDialog, showSuccessToast } from 'vant'
import { GH } from '@/api/github'
import { useStore } from '@/stores'
import TopBarMenu from '@/components/TopBarMenu.vue'
import type { GithubBranch, GithubRepo, PagesInfo } from '@/types'

const store = useStore()
const router = useRouter()

const list = ref<GithubRepo[]>([])
const loading = ref(false)
const finished = ref(false)
const refreshing = ref(false)
const error = ref(false)
const page = ref(1)
const PER = 30

// 分组：已部署 / 未部署
const deployedList = computed(() => list.value.filter((r) => r.has_pages))
const undeployedList = computed(() => list.value.filter((r) => !r.has_pages))

async function load(refresh = false) {
  try {
    error.value = false
    if (refresh) {
      page.value = 1
      list.value = []
    }
    const data = await GH.getRepos(PER, page.value, 'updated')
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

// ---- 部署面板 ----
const panelShow = ref(false)
const currentRepo = ref<GithubRepo | null>(null)
const branches = ref<GithubBranch[]>([])
const pagesInfo = ref<PagesInfo | null>(null)
const pagesError = ref(false)
const branchSheetShow = ref(false)
const actionLabel = ref<'enable' | 'switch'>('enable')

// Pages 信息缓存，避免反复请求同一仓库
const pagesCache = ref<Record<number, PagesInfo | null>>({})

function openPanel(repo: GithubRepo) {
  currentRepo.value = repo
  pagesInfo.value = null
  pagesError.value = false
  panelShow.value = true
  loadPages(repo)
  loadBranches(repo)
}

async function loadPages(repo: GithubRepo) {
  // 未部署仓库直接判定，无需请求
  if (!repo.has_pages) {
    pagesCache.value[repo.id] = null
    pagesInfo.value = null
    pagesError.value = true
    return
  }
  // 命中缓存则不重新请求
  if (repo.id in pagesCache.value) {
    pagesInfo.value = pagesCache.value[repo.id]
    pagesError.value = pagesCache.value[repo.id] === null
    return
  }
  try {
    const p = await GH.getPages(repo.full_name)
    pagesCache.value[repo.id] = p
    pagesInfo.value = p
    pagesError.value = false
  } catch {
    pagesCache.value[repo.id] = null
    pagesInfo.value = null
    pagesError.value = true
  }
}

async function loadBranches(repo: GithubRepo) {
  try {
    branches.value = await GH.getBranches(repo.owner.login, repo.name)
  } catch {
    branches.value = []
  }
}

function pickBranch(action: 'enable' | 'switch') {
  actionLabel.value = action
  branchSheetShow.value = true
}

async function onBranchSelected(b: GithubBranch) {
  const repo = currentRepo.value
  if (!repo) return
  branchSheetShow.value = false
  try {
    showToast('正在配置...')
    if (actionLabel.value === 'enable') {
      await GH.enablePages(repo.full_name, b.name)
      showSuccessToast('已启用 Pages')
    } else {
      await GH.updatePages(repo.full_name, b.name)
      showSuccessToast('已切换分支')
    }
    repo.has_pages = true
    await loadPages(repo)
  } catch {
    showToast('操作失败')
  }
}

// ---- 域名(CNAME) ----
const cname = ref('')
const cnameEdit = ref(false)

function openCname() {
  const info = pagesInfo.value
  cname.value = info?.cname ?? ''
  cnameEdit.value = true
}

function removeCnameNow() {
  cname.value = ''
  confirmCname()
}

async function confirmCname() {
  const repo = currentRepo.value
  if (!repo) return
  const domain = cname.value.trim()
  try {
    showToast('设置域名中...')
    let sha: string | undefined
    let exists = false
    try {
      const file = await GH.getContentItem(repo.owner.login, repo.name, 'CNAME')
      sha = file.sha
      exists = true
    } catch {
      exists = false
    }
    if (!domain) {
      if (exists && sha) await GH.removeCNAME(repo.owner.login, repo.name, sha)
      showSuccessToast(exists ? '已移除域名' : '当前无自定义域名')
      cnameEdit.value = false
      await loadPages(repo)
      return
    }
    await GH.setCNAME(repo.owner.login, repo.name, domain, exists ? sha : undefined)
    showSuccessToast('已设置域名')
    cnameEdit.value = false
    await loadPages(repo)
  } catch {
    showToast('设置域名失败')
  }
}

async function removePages() {
  const repo = currentRepo.value
  if (!repo) return
  await showConfirmDialog({
    title: '禁用 Pages',
    message: `确定禁用 ${repo.full_name} 的 GitHub Pages？`,
    confirmButtonText: '禁用',
  })
  try {
    showToast('禁用中...')
    await GH.disablePages(repo.full_name)
    showSuccessToast('已禁用')
    pagesInfo.value = null
    await loadPages(repo)
  } catch {
    showToast('禁用失败')
  }
}

function openSite() {
  const url = pagesInfo.value?.html_url
  if (url) window.open(url, '_blank')
  else if (currentRepo.value)
    window.open(`https://${currentRepo.value.owner.login}.github.io/${currentRepo.value.name}/`, '_blank')
}

// 官方域名：无论是否配置 CNAME，均显示仓库默认的 github.io 地址
const officialUrl = computed(() => {
  if (currentRepo.value)
    return `https://${currentRepo.value.owner.login}.github.io/${currentRepo.value.name}/`
  return ''
})

async function copyText(t: string) {
  if (!t) return
  try {
    await navigator.clipboard.writeText(t)
    showSuccessToast('已复制')
  } catch {
    showToast('复制失败')
  }
}
</script>

<template>
  <div class="page">
    <TopBarMenu title="部署" />

    <van-pull-refresh v-model="refreshing" @refresh="onRefresh">
      <van-list
        v-model:loading="loading"
        v-model:error="error"
        :finished="finished"
        finished-text="没有更多了"
        error-text="请求失败，点击重试"
        @load="onLoad"
      >
        <div v-if="deployedList.length" class="group">
          <div class="group-title">已部署</div>
          <van-cell-group inset>
            <van-cell
              v-for="repo in deployedList"
              :key="repo.id"
              :title="repo.name"
              is-link
              @click="openPanel(repo)"
            />
          </van-cell-group>
        </div>

        <div v-if="undeployedList.length" class="group">
          <div class="group-title">未部署</div>
          <van-cell-group inset>
            <van-cell
              v-for="repo in undeployedList"
              :key="repo.id"
              :title="repo.name"
              is-link
              @click="openPanel(repo)"
            />
          </van-cell-group>
        </div>

        <van-empty v-if="!list.length && !loading && !error" description="暂无仓库" />
      </van-list>
    </van-pull-refresh>

    <!-- 部署面板 -->
    <van-popup v-model:show="panelShow" round position="bottom" class="panel-pop">
      <div v-if="currentRepo" class="panel">
        <div class="panel-title">
          <span class="ellipsis">{{ currentRepo.full_name }}</span>
          <van-icon name="cross" class="panel-close" @click="panelShow = false" />
        </div>

        <div class="panel-status">
          <div class="status-row">
            <span>Pages 状态</span>
            <van-tag :type="pagesInfo ? 'success' : (pagesError ? 'default' : 'success')" plain>
              {{ pagesInfo ? (pagesInfo.status || '已启用') : (currentRepo?.has_pages ? '已启用' : '未启用') }}
            </van-tag>
          </div>
          <div v-if="pagesInfo" class="status-row">
            <span>部署分支</span>
            <span class="status-val">{{ pagesInfo.source?.branch || '-' }}</span>
          </div>
          <div class="status-row">
            <span>自定义域名</span>
            <span v-if="pagesInfo?.cname" class="status-val domain-copy" @click="copyText(pagesInfo.cname as string)">
              {{ pagesInfo.cname }}
              <van-icon name="copy-o" />
            </span>
            <span v-else class="status-val">未设置</span>
          </div>
          <div class="status-row">
            <span>官方域名</span>
            <span v-if="officialUrl" class="status-val domain-copy" @click="copyText(officialUrl)">
              {{ officialUrl }}
              <van-icon name="copy-o" />
            </span>
            <span v-else class="status-val">—</span>
          </div>
        </div>

        <van-cell-group inset title="部署操作">
          <van-cell v-if="!pagesInfo" title="启用 Pages" is-link @click="pickBranch('enable')" />
          <van-cell v-else title="切换部署分支" is-link @click="pickBranch('switch')" />
          <van-cell title="设置自定义域名" is-link @click="openCname" />
          <van-cell v-if="pagesInfo?.cname" title="移除自定义域名" is-link class="danger-cell" @click="removeCnameNow" />
          <van-cell v-if="pagesInfo" title="禁用 Pages" is-link class="danger-cell" @click="removePages" />
        </van-cell-group>

        <van-button round block type="primary" class="panel-open" @click="openSite">访问站点</van-button>
      </div>
    </van-popup>

    <van-action-sheet
      v-model:show="branchSheetShow"
      :actions="branches.map((b) => ({ name: b.name, branchName: b.name }))"
      cancel-text="取消"
      close-on-click-action
      @select="(a) => onBranchSelected({ name: (a as any).branchName } as GithubBranch)"
    />

    <!-- 域名编辑 -->
    <van-popup v-model:show="cnameEdit" round position="bottom" class="panel-pop">
      <div class="panel">
        <div class="panel-title">自定义域名</div>
        <van-field v-model="cname" label="域名" placeholder="例如 www.example.com" clearable />
        <div class="panel-btns">
          <van-button round plain type="default" class="btn-flex" @click="cnameEdit = false">取消</van-button>
          <van-button round type="primary" class="btn-flex" @click="confirmCname">保存</van-button>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<style scoped>
.group {
  margin-bottom: 12px;
}
.group-title {
  padding: 2px 14px 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--app-text-sub);
  letter-spacing: 0.5px;
}
.panel-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 17px;
  font-weight: 600;
  color: var(--app-text);
  margin-bottom: 8px;
}
.panel-title {  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 17px;
  font-weight: 600;
  color: var(--app-text);
  margin-bottom: 8px;
}
.panel-close {
  font-size: 18px;
  color: var(--app-text-sub);
  padding: 4px;
}
.panel-status {
  margin: 8px 0 16px;
  padding: 12px 16px;
  border-radius: 8px;
  background: var(--app-bg);
}
.status-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
  color: var(--app-text);
  padding: 6px 0;
  gap: 12px;
}
.status-val {
  color: var(--app-text-sub);
  text-align: right;
  word-break: break-all;
  min-width: 0;
}
.domain-copy {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--app-accent);
}
.domain-copy:active {
  opacity: 0.6;
}
.domain-copy .van-icon {
  font-size: 13px;
}
.link {
  color: var(--app-accent);
}
.danger-cell :deep(.van-cell__title) {
  color: var(--app-danger);
}
.panel-btns {
  display: flex;
  gap: 12px;
  margin-top: 16px;
}
.panel-pop {
  padding: 20px 16px;
  max-height: 80vh;
  overflow-y: auto;
}
.panel-open {
  margin-top: 16px;
}
.btn-flex {
  flex: 1;
}
</style>
