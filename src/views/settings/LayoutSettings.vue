<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useStore } from '@/stores'

const router = useRouter()
const store = useStore()

const viewMode = ref(store.state.settings.viewMode)
const folderFirst = ref(store.state.settings.folderFirst)

function onViewModeChange(v: boolean) {
  store.updateSettings({ viewMode: v ? 'grid' : 'list' })
  viewMode.value = v ? 'grid' : 'list'
}
</script>

<template>
  <div class="page">
    <van-nav-bar title="文件与文件夹布局" left-arrow @click-left="router.back()" />
    <van-cell-group inset>
      <van-cell title="网格视图" label="文件与文件夹列表以网格方式展示" center>
        <template #right-icon>
          <van-switch :model-value="viewMode === 'grid'" @update:model-value="onViewModeChange" />
        </template>
      </van-cell>
      <van-cell title="文件夹置顶" label="排序时文件夹位于文件之前" center>
        <template #right-icon>
          <van-switch
            v-model="folderFirst"
            @change="(v: any) => store.updateSettings({ folderFirst: !!v })"
          />
        </template>
      </van-cell>
    </van-cell-group>
  </div>
</template>
