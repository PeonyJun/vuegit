<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { GH } from '@/api/github'
import { useStore } from '@/stores'
import { formatTime } from '@/utils/format'
import {
  createSearchQuery,
  REPO_FILTER_DEFAULTS,
  LANGUAGES,
  type RepoFilter,
  type SearchCategory,
} from '@/utils/searchQuery'
import { openDrawer } from '@/composables/useDrawer'
import RepoCard from '@/components/RepoCard.vue'
import {
  searchRepoMenuItems,
  SEARCH_USER_MENU,
  SEARCH_CODE_MENU,
  SEARCH_ISSUE_MENU,
} from '@/composables/useContextMenu'
import { repoZipUrl, triggerDownload } from '@/utils/proxy'
import type {
  GithubRepo,
  CodeSearchItem,
  UserSearchItem,
  IssueSearchItem,
} from '@/types'

const store = useStore()
const router = useRouter()

const category = ref<SearchCategory>('repositories')

const tabOpts: { name: SearchCategory; label: string }[] = [
  { name: 'repositories', label: '仓库' },
  { name: 'code', label: '代码' },
  { name: 'users', label: '用户' },
  { name: 'issues', label: 'Issues' },
]

const keyword = ref('')
const filter = ref<RepoFilter>({ ...REPO_FILTER_DEFAULTS })

// 排序
const repoSorts = [
  { text: '最佳匹配', value: '' },
  { text: '星标最多', value: 'stars' },
  { text: '复刻最多', value: 'forks' },
  { text: '最近更新', value: 'updated' },
]
const codeSorts = [
  { text: '最佳匹配', value: '' },
  { text: '最近索引', value: 'indexed' },
]
const userSorts = [
  { text: '最佳匹配', value: '' },
  { text: '关注者最多', value: 'followers' },
  { text: '仓库最多', value: 'repositories' },
]
const issueSorts = [
  { text: '最佳匹配', value: '' },
  { text: '评论最多', value: 'comments' },
  { text: '最新创建', value: 'created' },
  { text: '最近更新', value: 'updated' },
]
const sortInput = ref('')

const sortOptions = computed(() => {
  switch (category.value) {
    case 'repositories':
      return repoSorts
    case 'code':
      return codeSorts
    case 'users':
      return userSorts
    case 'issues':
      return issueSorts
  }
})

// ---- 筛选面板 ----
const filterShow = ref(false)
const starsOptions = [
  { text: '不限', value: 'any' },
  { text: '>= 100', value: '100' },
  { text: '>= 1k', value: '1000' },
  { text: '>= 10k', value: '10000' },
]
const pushedOptions = [
  { text: '不限', value: 'any' },
  { text: '近一周', value: 'week' },
  { text: '近一月', value: 'month' },
  { text: '近一年', value: 'year' },
]

// ---- 结果 ----
// 仓库筛选条件是否有生效
const hasFilter = computed(
  () =>
    !!filter.value.language ||
    filter.value.stars !== 'any' ||
    filter.value.pushedRange !== 'any' ||
    filter.value.archived !== 'any',
)
const repos = ref<GithubRepo[]>([])
const codeItems = ref<CodeSearchItem[]>([])
const users = ref<UserSearchItem[]>([])
const issues = ref<IssueSearchItem[]>([])
const totalCount = ref(0)
const loading = ref(false)
const finished = ref(false)
const refreshing = ref(false)
const error = ref(false)
const searched = ref(false)
const page = ref(1)
const PER = 20

watch(category, () => resetForCategory())

// 切换类别：仅清空结果等待用户操作，不自动搜索
function resetForCategory() {
  repos.value = []
  codeItems.value = []
  users.value = []
  issues.value = []
  page.value = 1
  totalCount.value = 0
  finished.value = false
  searched.value = false
}

function resetAndLoad() {
  resetForCategory()
  if (keyword.value.trim()) doSearch(1)
}

async function doSearch(p = 1) {
  page.value = p
  const q = createSearchQuery(category.value, keyword.value, filter.value)
  searched.value = true
  loading.value = true
  error.value = false
  const sort = sortInput.value || undefined
  try {
    switch (category.value) {
      case 'repositories': {
        const res = await GH.searchPublicRepos(q, p, PER, sort as any)
        repos.value = p === 1 ? res.items : repos.value.concat(res.items)
        totalCount.value = res.total_count
        finished.value = repos.value.length >= res.total_count || res.items.length < PER
        break
      }
      case 'code': {
        const res = await GH.searchCode(q, p, PER, sort as any)
        codeItems.value = p === 1 ? res.items : codeItems.value.concat(res.items)
        totalCount.value = res.total_count
        finished.value = codeItems.value.length >= res.total_count || res.items.length < PER
        break
      }
      case 'users': {
        const res = await GH.searchUsers(q, p, PER, sort as any)
        users.value = p === 1 ? res.items : users.value.concat(res.items)
        totalCount.value = res.total_count
        finished.value = users.value.length >= res.total_count || res.items.length < PER
        break
      }
      case 'issues': {
        const res = await GH.searchIssues(q, p, PER, sort as any)
        issues.value = p === 1 ? res.items : issues.value.concat(res.items)
        totalCount.value = res.total_count
        finished.value = issues.value.length >= res.total_count || res.items.length < PER
        break
      }
    }
  } catch (e) {
    error.value = true
    showToast('搜索失败，请稍后重试')
  } finally {
    loading.value = false
    refreshing.value = false
  }
}

function onSearch() {
  if (!keyword.value.trim()) return
  resetAndLoad()
}

function onRefresh() {
  doSearch(1)
}
function onLoad() {
  // 未执行过搜索或无关键词时，不要因 van-list 触发而自动搜索
  if (!searched.value || !keyword.value.trim() || finished.value) {
    loading.value = false
    return
  }
  doSearch(page.value + 1)
}

function applyFilter() {
  filterShow.value = false
  if (!keyword.value.trim()) return
  resetAndLoad()
}

function openRepo(repo: GithubRepo) {
  router.push({ name: 'RepoDetail', params: { owner: repo.owner.login, name: repo.name } })
}
function openUser(u: UserSearchItem) {
  router.push({ name: 'Repos', query: { mode: 'other', user: u.login } })
}
function openCode(c: CodeSearchItem) {
  window.open(`${c.repository.html_url}/blob/master/${c.path}`, '_blank')
}
function openIssue(i: IssueSearchItem) {
  window.open(i.html_url, '_blank')
}
function repoOfIssue(i: IssueSearchItem): string {
  const m = i.repository_url.match(/\/repos\/([^/]+)\/([^/]+)/)
  return m ? `${m[1]}/${m[2]}` : ''
}

// ---- 长按菜单 ----
const showSheet = ref(false)
const sheetActions = ref<{ name: string; danger?: boolean }[]>([])
const currentItem = ref<{
  kind: 'repo' | 'user' | 'code' | 'issue'
  repo?: GithubRepo
  user?: UserSearchItem
  code?: CodeSearchItem
  issue?: IssueSearchItem
} | null>(null)

let pressTimer: ReturnType<typeof setTimeout> | null = null

function buildActions(target: {
  kind: 'repo' | 'user' | 'code' | 'issue'
  repo?: GithubRepo
  user?: UserSearchItem
  code?: CodeSearchItem
  issue?: IssueSearchItem
}) {
  const login = store.activeAccount.value?.login ?? ''
  let defs
  if (target.kind === 'repo' && target.repo) {
    defs = searchRepoMenuItems(
      target.repo,
      login,
      store.state.settings.menuVisibility.search,
    )
  } else if (target.kind === 'user') {
    defs = [...SEARCH_USER_MENU]
  } else if (target.kind === 'code') {
    defs = [...SEARCH_CODE_MENU]
  } else {
    defs = [...SEARCH_ISSUE_MENU]
  }
  sheetActions.value = defs.map((m) => ({ name: m.text, danger: m.danger ?? false }))
}

function onPressStart(target: {
  kind: 'repo' | 'user' | 'code' | 'issue'
  repo?: GithubRepo
  user?: UserSearchItem
  code?: CodeSearchItem
  issue?: IssueSearchItem
}) {
  currentItem.value = target
  buildActions(target)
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

async function doFork(repo: GithubRepo) {
  try {
    showToast('复刻中...')
    await GH.createFork(repo.full_name)
    showToast('已发起复刻')
  } catch {
    showToast('复刻失败')
  }
}

function copyText(t: string) {
  try {
    window.navigator.clipboard.writeText(t)
    showToast('已复制')
  } catch {
    showToast('复制失败')
  }
}

async function onAction(item: { name: string; danger?: boolean }) {
  const it = currentItem.value
  if (!it) return
  const A = item.name
  const repo = it.repo
  switch (A) {
    case '仓库详情':
      if (repo) openRepo(repo)
      break
    case '所有仓库':
      if (it.user) router.push({ name: 'Repos', query: { mode: 'other', user: it.user.login } })
      else if (repo) router.push({ name: 'Repos', query: { mode: 'other', user: repo.owner.login } })
      break
    case '复刻仓库':
      if (repo) await doFork(repo)
      break
    case '代理下载':
      if (repo) {
        triggerDownload(repoZipUrl(repo.full_name, repo.default_branch, store.state.settings))
        showToast('开始下载仓库压缩包')
      }
      break
    case '仓库链接':
      if (repo) copyText(repo.html_url)
      else if (it.code) copyText(it.code.repository.html_url)
      break
    case '复制raw链接':
      if (repo) copyText(repo.html_url + '.zip')
      break
    case '用户详情':
      if (it.user) router.push({ name: 'Repos', query: { mode: 'other', user: it.user.login } })
      break
    case '个人主页链接':
      if (it.user) copyText(it.user.html_url)
      break
    case '查看文件':
      if (it.code) openCode(it.code)
      break
    case '进入所在目录':
      if (it.code) {
        const dirPath = it.code.path.split('/').slice(0, -1).join('/')
        router.push({
          name: 'Files',
          params: {
            owner: it.code.repository.owner.login,
            name: it.code.repository.name,
            branch: 'HEAD',
            path: dirPath,
          },
        })
      }
      break
    case '复制文件链接':
      if (it.code) copyText(it.code.html_url)
      break
    case '查看详情':
      if (it.issue) openIssue(it.issue)
      break
    case '复制链接':
      if (it.issue) copyText(it.issue.html_url)
      else if (it.code) copyText(it.code.html_url)
      break
  }
}

const currentItems = computed(() => {
  switch (category.value) {
    case 'repositories':
      return repos.value
    case 'code':
      return codeItems.value
    case 'users':
      return users.value
    case 'issues':
      return issues.value
  }
})
</script>

<template>
  <div class="page">
    <div class="top-searchbar">
      <div class="menu-btn" @click="openDrawer">
        <van-icon name="wap-nav" size="20" />
      </div>
      <van-search
        v-model="keyword"
        placeholder="搜索仓库、代码、用户、Issues"
        shape="round"
        show-action
        class="top-search"
        @search="onSearch"
      >
        <template #action>
          <div class="go-btn" :class="{ 'is-loading': loading }" @click="onSearch">搜索</div>
        </template>
      </van-search>
    </div>

    <!-- 类别切换 + 筛选/排序 同行 -->
    <div class="cat-row">
      <van-tabs v-model:active="category" class="cat-tabs">
        <van-tab v-for="t in tabOpts" :key="t.name" :name="t.name" :title="t.label" />
      </van-tabs>

      <div class="cat-actions">
        <div class="filter-btn" @click="filterShow = true">
          <van-icon name="filter-o" />
          <span>筛选</span>
          <span v-if="category === 'repositories' && hasFilter" class="filter-dot" />
        </div>

        <van-dropdown-menu class="sort-area">
          <van-dropdown-item
            v-model="sortInput"
            title="排序"
            :options="sortOptions"
          />
        </van-dropdown-menu>
      </div>
    </div>

    <!-- 结果 -->
    <van-pull-refresh v-model="refreshing" @refresh="onRefresh">
      <van-list
        v-model:loading="loading"
        v-model:error="error"
        :finished="finished"
        finished-text="没有更多了"
        error-text="请求失败，点击重试"
        @load="onLoad"
      >
        <div v-if="searched" class="result-meta">
          共 {{ totalCount }} 条结果
        </div>

        <!-- 仓库 -->
        <div v-if="category === 'repositories' && repos.length" class="list-cards">
          <template v-for="repo in repos" :key="repo.id">
            <RepoCard
              :repo="repo"
              :title="repo.full_name"
              :proxy-settings="store.state.settings"
              clickable
              @click="openRepo(repo)"
              @touchstart.stop="onPressStart({ kind: 'repo', repo })"
              @touchend="onPressEnd"
              @touchcancel="onPressEnd"
            />
          </template>
        </div>

        <!-- 代码 -->
        <div v-else-if="category === 'code' && codeItems.length" class="list-cards">
          <div
            v-for="(c, i) in codeItems"
            :key="c.sha + i"
            class="fmt-card col"
            @click="openCode(c)"
            @touchstart.stop="onPressStart({ kind: 'code', code: c })"
            @touchend="onPressEnd"
            @touchcancel="onPressEnd"
          >
            <div class="code-title">
              <span class="rc-name ellipsis">{{ c.repository.full_name }}</span>
            </div>
            <div class="code-path ellipsis">
              <van-icon name="doc" />
              {{ c.path }}
            </div>
            <div v-if="c.text_matches && c.text_matches.length" class="code-frag">
              <div
                v-for="(m, mi) in c.text_matches.slice(0, 2)"
                :key="mi"
                class="code-line"
              >{{ m.fragment }}</div>
            </div>
            <div class="rc-meta">
              <span class="rc-lang">
                <van-tag plain type="primary">{{ c.repository.language || '代码' }}</van-tag>
              </span>
            </div>
          </div>
        </div>

        <!-- 用户 -->
        <div v-else-if="category === 'users' && users.length" class="list-cards">
          <div
            v-for="u in users"
            :key="u.id"
            class="fmt-card"
            @click="openUser(u)"
            @touchstart.stop="onPressStart({ kind: 'user', user: u })"
            @touchend="onPressEnd"
            @touchcancel="onPressEnd"
          >
            <img class="rc-avatar" :src="u.avatar_url" loading="lazy" :alt="u.login" />
            <div class="rc-body">
              <div class="rc-name ellipsis">{{ u.login }}</div>
              <div class="rc-meta">
                <span class="rc-stat">
                  <van-icon name="manager" />
                  {{ u.followers ?? 0 }} 关注者
                </span>
                <span v-if="u.public_repos" class="rc-stat">
                  <van-icon name="apps-o" />
                  {{ u.public_repos }} 仓库
                </span>
              </div>
            </div>
            <van-icon name="arrow" class="rc-arrow" />
          </div>
        </div>

        <!-- Issues -->
        <div v-else-if="category === 'issues' && issues.length" class="list-cards">
          <div
            v-for="i in issues"
            :key="i.id"
            class="fmt-card col"
            @click="openIssue(i)"
            @touchstart.stop="onPressStart({ kind: 'issue', issue: i })"
            @touchend="onPressEnd"
            @touchcancel="onPressEnd"
          >
            <div class="code-title">
              <span class="rc-name ellipsis">{{ i.title }}</span>
            </div>
            <div class="issue-meta">
              <van-tag :type="i.state === 'open' ? 'success' : 'default'" plain>{{ i.state }}</van-tag>
              <span>{{ repoOfIssue(i) }}</span>
              <span class="rc-stat"><van-icon name="comment-o" />{{ i.comments }}</span>
              <span class="rc-stat"><van-icon name="clock-o" />{{ formatTime(i.updated_at) }}</span>
            </div>
          </div>
        </div>

        <van-empty v-if="searched && currentItems.length === 0 && !loading && !error" description="无结果" />
        <van-empty v-if="!searched && !loading" description="输入关键词开始搜索" />
      </van-list>
    </van-pull-refresh>

    <!-- 长按菜单 -->
    <van-action-sheet
      v-model:show="showSheet"
      :actions="sheetActions"
      cancel-text="取消"
      close-on-click-action
      @select="onAction"
    />

    <!-- 筛选面板 -->
    <van-popup v-model:show="filterShow" round position="bottom" class="filter-pop">
      <div class="filter-panel">
        <div class="filter-title">筛选</div>

        <template v-if="category === 'repositories'">
          <div class="f-group">
            <div class="f-label">语言</div>
            <div class="f-options">
              <van-tag
                v-for="lang in LANGUAGES"
                :key="lang"
                :type="filter.language === lang ? 'primary' : 'default'"
                plain
                class="f-tag"
                @click="filter.language = lang"
              >{{ lang || '全部' }}</van-tag>
            </div>
          </div>

          <div class="f-group">
            <div class="f-label">Stars 数量</div>
            <div class="f-row">
              <van-tag
                v-for="s in starsOptions"
                :key="s.value"
                :type="filter.stars === s.value ? 'primary' : 'default'"
                plain
                class="f-tag"
                @click="filter.stars = s.value as any"
              >{{ s.text }}</van-tag>
            </div>
          </div>

          <div class="f-group">
            <div class="f-label">最近更新</div>
            <div class="f-row">
              <van-tag
                v-for="p in pushedOptions"
                :key="p.value"
                :type="filter.pushedRange === p.value ? 'primary' : 'default'"
                plain
                class="f-tag"
                @click="filter.pushedRange = p.value as any"
              >{{ p.text }}</van-tag>
            </div>
          </div>

          <div class="f-group">
            <div class="f-label">归档 / 复刻</div>
            <div class="f-switches">
              <div class="f-switch-line">
                <span>归档仓库</span>
                <van-radio-group v-model="filter.archived" direction="horizontal">
                  <van-radio name="include">包含</van-radio>
                  <van-radio name="exclude">排除</van-radio>
                  <van-radio name="any">不限</van-radio>
                </van-radio-group>
              </div>
              <div class="f-switch-line">
                <span>复刻仓库</span>
                <van-radio-group v-model="filter.fork" direction="horizontal">
                  <van-radio name="include">包含</van-radio>
                  <van-radio name="exclude">排除</van-radio>
                  <van-radio name="any">不限</van-radio>
                </van-radio-group>
              </div>
            </div>
          </div>
        </template>

        <template v-else-if="category === 'code'">
          <div class="f-group">
            <div class="f-label">语言</div>
            <div class="f-options">
              <van-tag
                v-for="lang in LANGUAGES"
                :key="lang"
                :type="filter.language === lang ? 'primary' : 'default'"
                plain
                class="f-tag"
                @click="filter.language = lang"
              >{{ lang || '全部' }}</van-tag>
            </div>
          </div>
        </template>

        <template v-else>
          <van-empty description="该类暂无可筛选维度，可直接搜索" :image-size="80" />
        </template>

        <div class="filter-btns">
          <van-button round plain type="default" class="btn-flex" @click="filter = { ...REPO_FILTER_DEFAULTS }">重置</van-button>
          <van-button round type="primary" class="btn-flex" @click="applyFilter">应用筛选</van-button>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<style scoped>
.page {
  min-height: 100vh;
}
.top-searchbar {
  display: flex;
  align-items: center;
  padding: 8px 12px 4px;
}
.menu-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 6px;
  color: var(--app-text);
  border-radius: 6px;
  flex-shrink: 0;
}
.menu-btn:active {
  background: var(--app-bg);
}
.menu-btn > .van-icon {
  width: 20px;
  height: 20px;
}
.top-search {
  flex: 1;
  min-width: 0;
  padding: 0;
  background: transparent;
}
.top-search :deep(.van-search__content) {
  background: transparent;
  border: none;
  padding: 0 0 0 4px;
}
.top-search :deep(.van-search__field) {
  padding: 0;
}
.top-search :deep(.van-search__content .van-search__field .van-field__body) {
  height: 32px;
}
.top-search :deep(.van-search__content .van-search__field) {
  height: 32px;
}
.top-search :deep(.van-search__content .van-search__field .van-field__left-icon) {
  color: var(--app-text-sub);
}
.top-search :deep(.van-search__content .van-search__field .van-field__control) {
  color: var(--app-text);
  height: 32px;
}
.top-search :deep(.van-search__content .van-search__field .van-field__control::placeholder) {
  color: var(--app-text-sub);
}
.top-search :deep(.van-search__action) {
  padding: 0 0 0 10px;
}
.go-btn {
  color: var(--app-accent);
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
  padding: 8px;
}
.go-btn:active {
  opacity: 0.7;
}
.go-btn.is-loading {
  opacity: 0.4;
}
.cat-row {
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 8px 4px 0;
  padding: 4px 6px;
  background: var(--app-card-bg);
  border: 1px solid var(--app-divider);
  border-radius: var(--app-radius-md);
}
.cat-tabs {
  flex: 1;
  min-width: 0;
}
.cat-tabs :deep(.van-tabs__nav) {
  background: transparent;
}
.cat-tabs :deep(.van-tabs__wrap) {
  justify-content: flex-start;
  height: 34px;
}
.cat-tabs :deep(.van-tabs__line) {
  width: 20px;
  height: 3px;
  border-radius: 3px;
}
.cat-actions {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: 0;
  padding-left: 4px;
}
.filter-btn {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  font-size: 13px;
  color: var(--app-text);
  line-height: 1;
  padding: 9px 6px;
  white-space: nowrap;
}
.filter-btn:active {
  opacity: 0.6;
}
.filter-btn > .van-icon {
  font-size: 15px;
}
.filter-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--app-accent);
  flex-shrink: 0;
}
.sort-area {
  min-width: 72px;
  margin-left: 2px;
}
.sort-area :deep(.van-dropdown-menu__bar) {
  box-shadow: none;
  background: transparent;
  height: 34px;
}
.sort-area :deep(.van-dropdown-menu__title) {
  font-size: 13px;
  padding: 0 10px 0 4px;
}
.btn-flex {
  flex: 1;
}
.filter-pop {
  max-height: 70%;
  padding: 20px 16px;
}
.result-meta {
  font-size: 12px;
  color: var(--app-text-sub);
  padding: 4px;
}
.cell-avatar {
  margin-right: 12px;
}
.list-cards {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.fmt-card {
  padding: 14px 12px;
  background: var(--app-card-bg);
  border-radius: 12px;
  border: 1px solid var(--app-divider);
  display: flex;
  align-items: center;
  gap: 12px;
}
.fmt-card:active {
  background: var(--app-bg);
}
.rc-avatar {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  object-fit: cover;
  background: var(--gh-avatar-bg);
  flex-shrink: 0;
}
.rc-body {
  flex: 1;
  min-width: 0;
}
.rc-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--app-text);
  line-height: 1.35;
}
.rc-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 12px;
  color: var(--app-text-sub);
  margin-top: 6px;
}
.rc-stat {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.rc-arrow {
  color: var(--app-text-sub);
}
.code-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}
.col {
  flex-direction: column;
  align-items: stretch;
}
.code-path {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--app-text-sub);
  margin-top: 6px;
}
.code-frag {
  margin-top: 8px;
}
.code-line {
  font-family: monospace;
  font-size: 12px;
  color: var(--app-text-sub);
  background: var(--app-bg);
  border-radius: 6px;
  padding: 8px 10px;
  margin-top: 4px;
  white-space: pre-wrap;
  word-break: break-all;
}
.issue-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  color: var(--app-text-sub);
  margin-top: 8px;
}
.filter-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--app-text);
  margin-bottom: 12px;
}
.f-group {
  margin-bottom: 16px;
}
.f-label {
  font-size: 14px;
  font-weight: 600;
  color: var(--app-text);
  margin-bottom: 8px;
}
.f-options,
.f-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.f-tag {
  padding: 6px 12px;
  font-size: 13px;
  border-radius: 999px;
}
.f-switches {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.f-switch-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
  color: var(--app-text);
}
.filter-btns {
  display: flex;
  gap: 12px;
  margin-top: 8px;
}
</style>
