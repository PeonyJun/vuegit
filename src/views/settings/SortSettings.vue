<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { useStore } from '@/stores'

const router = useRouter()
const store = useStore()

const sortRule = ref<string>(store.state.settings.sortRule)

const sortOptions = [
  { value: 'updated', label: '最近更新', desc: '按 Push 时间排序' },
  { value: 'created', label: '创建时间', desc: '按创建时间排序' },
  { value: 'pushed', label: '最近推送', desc: '按 Pushed At 排序' },
  { value: 'name', label: '名称', desc: '按名称字母排序' },
]

function onSortChange(v: string) {
  store.updateSettings({ sortRule: v as any })
  sortRule.value = v
  showToast('已应用排序')
}
</script>

<template>
  <div class="page">
    <van-nav-bar title="仓库排序" left-arrow @click-left="router.back()" />
    <van-cell-group inset>
      <van-radio-group :model-value="sortRule" @update:model-value="onSortChange">
        <van-cell
          v-for="s in sortOptions"
          :key="s.value"
          :title="s.label"
          :label="s.desc"
          clickable
          @click="onSortChange(s.value)"
        >
          <template #right-icon>
            <van-radio :name="s.value" />
          </template>
        </van-cell>
      </van-radio-group>
    </van-cell-group>
  </div>
</template>
