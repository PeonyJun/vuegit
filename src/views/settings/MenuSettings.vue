<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useStore } from '@/stores'
import { MENU_DEFS } from '@/composables/useContextMenu'
import type { MenuCategory } from '@/types'

const router = useRouter()
const store = useStore()

const group = ref<'own' | 'other'>('own')

const ownTabs: { key: MenuCategory; label: string }[] = [
  { key: 'repo', label: '仓库' },
  { key: 'folder', label: '文件夹' },
  { key: 'file', label: '文件' },
]
const otherTabs: { key: MenuCategory; label: string }[] = [
  { key: 'search', label: '搜索' },
  { key: 'favorite', label: '收藏' },
]

const activeTab = ref<MenuCategory>('repo')
const visibleTabs = computed(() => (group.value === 'own' ? ownTabs : otherTabs))
watch(
  () => group.value,
  (g) => {
    activeTab.value = g === 'own' ? 'repo' : 'search'
  },
)

const menuVisibility = computed(
  () => store.state.settings.menuVisibility[activeTab.value] ?? {},
)

const activeDefs = computed(() => MENU_DEFS[activeTab.value])
const enabledCount = computed(() => activeDefs.value.filter((def) => menuVisibility.value[def.action] !== false).length)
const actionGroups = computed(() => [
  { title: '常用操作', items: activeDefs.value.filter((def) => ['multiSelect', 'viewDetails', 'goToDirectory', 'togglePin', 'viewUserRepos'].includes(def.action)) },
  { title: '分享与下载', items: activeDefs.value.filter((def) => ['copyPagesLink', 'copyCustomDomainLink', 'copyGitHubLink', 'copyRepoGitHubLink', 'copyLink', 'copyProxy', 'download', 'downloadFolder', 'downloadRepoDirect'].includes(def.action)) },
  { title: '管理操作', items: activeDefs.value.filter((def) => !['multiSelect', 'viewDetails', 'goToDirectory', 'togglePin', 'viewUserRepos', 'copyPagesLink', 'copyCustomDomainLink', 'copyGitHubLink', 'copyRepoGitHubLink', 'copyLink', 'copyProxy', 'download', 'downloadFolder', 'downloadRepoDirect'].includes(def.action)) },
].filter((group) => group.items.length))

function setAll(visible: boolean) {
  activeDefs.value.forEach((def) => store.updateMenuVisibility(activeTab.value, def.action, visible))
}

function resetCurrent() {
  setAll(true)
}
</script>

<template>
  <div class="page">
    <van-nav-bar title="长按菜单配置" left-arrow @click-left="router.back()" />

    <div class="intro">
      <div class="intro-icon"><van-icon name="apps-o" /></div>
      <div>
        <div class="intro-title">按住列表项打开菜单</div>
        <div class="intro-desc">关闭低频操作，让菜单更适合你的使用习惯</div>
      </div>
    </div>

    <div class="group-switch" role="tablist">
      <div class="group-pill" :class="{ on: group === 'own' }" @click="group = 'own'">
        我的
      </div>
      <div class="group-pill" :class="{ on: group === 'other' }" @click="group = 'other'">
        搜索与收藏
      </div>
    </div>

    <van-tabs v-model:active="activeTab" animated>
      <van-tab v-for="c in visibleTabs" :key="c.key" :title="c.label" :name="c.key">
        <div class="menu-toolbar">
          <span>已启用 {{ enabledCount }}/{{ activeDefs.length }}</span>
          <div class="toolbar-actions">
            <button type="button" @click="setAll(true)">全部开启</button>
            <button type="button" @click="resetCurrent">恢复默认</button>
          </div>
        </div>
        <div v-for="group in actionGroups" :key="group.title" class="action-group">
          <div class="group-title">{{ group.title }}</div>
          <van-cell-group inset>
            <van-cell v-for="def in group.items" :key="def.action" :title="def.text" center>
              <template #right-icon>
                <van-switch
                  :model-value="menuVisibility[def.action] !== false"
                  @update:model-value="(v: any) => store.updateMenuVisibility(activeTab, def.action, !!v)"
                />
              </template>
            </van-cell>
          </van-cell-group>
        </div>
      </van-tab>
    </van-tabs>
  </div>
</template>

<style scoped>
.group-switch {
  display: flex;
  gap: 8px;
  padding: 12px 16px;
}
.intro {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 4px 0 4px;
  padding: 14px 4px;
}
.intro-icon {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 10px;
  color: var(--app-accent);
  background: color-mix(in srgb, var(--app-accent) 12%, transparent);
  font-size: 21px;
}
.intro-title {
  color: var(--app-text);
  font-size: 14px;
  font-weight: 600;
}
.intro-desc {
  margin-top: 3px;
  color: var(--app-text-sub);
  font-size: 12px;
}
.group-pill {
  flex: 1;
  text-align: center;
  padding: 8px 0;
  border-radius: 18px;
  font-size: 14px;
  color: var(--app-text-sub);
  background: var(--app-bg);
  border: 1px solid var(--app-divider);
}
.group-pill.on {
  color: var(--app-card-bg);
  background: var(--app-accent);
  border-color: var(--app-accent);
  font-weight: 600;
}
.menu-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 4px 8px;
  color: var(--app-text-sub);
  font-size: 12px;
}
.toolbar-actions {
  display: flex;
  gap: 14px;
}
.toolbar-actions button {
  padding: 0;
  border: 0;
  color: var(--app-accent);
  background: transparent;
  font: inherit;
}
.action-group + .action-group {
  margin-top: 14px;
}
.group-title {
  padding: 0 4px 8px;
  color: var(--app-text-sub);
  font-size: 12px;
  font-weight: 600;
}
</style>
