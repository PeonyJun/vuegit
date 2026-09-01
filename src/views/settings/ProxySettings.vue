<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showSuccessToast } from 'vant'
import { useStore } from '@/stores'

const router = useRouter()
const store = useStore()

const contentProxy = ref(store.state.settings.contentProxyPrefix)
const downloadProxy = ref(store.state.settings.downloadProxyPrefix)
const proxyEnable = ref(store.state.settings.proxyGlobalEnable)

function onProxyToggle(v: boolean) {
  store.updateSettings({ proxyGlobalEnable: v })
}
function onProxyBlur() {
  store.updateSettings({
    contentProxyPrefix: contentProxy.value.trim(),
    downloadProxyPrefix: downloadProxy.value.trim(),
  })
  showSuccessToast('代理已保存')
}
function setProxyPreset(kind: 'content' | 'download', url: string) {
  if (kind === 'content') contentProxy.value = url
  else downloadProxy.value = url
  store.updateSettings({
    contentProxyPrefix: contentProxy.value.trim(),
    downloadProxyPrefix: downloadProxy.value.trim(),
  })
  showToast('已应用代理')
}
</script>

<template>
  <div class="page">
    <van-nav-bar title="网络代理" left-arrow @click-left="router.back()" />
    <van-cell-group inset>
      <van-cell title="全局代理开关" center>
        <template #right-icon>
          <van-switch :model-value="proxyEnable" @update:model-value="onProxyToggle" />
        </template>
      </van-cell>
      <van-field v-model="contentProxy" label="访问代理" placeholder="https://gh-proxy.org/" clearable />
      <van-field v-model="downloadProxy" label="下载代理" placeholder="https://down.ksx.qzz.io/" clearable @blur="onProxyBlur" />
      <div class="proxy-presets">
        <van-tag plain type="primary" @click="setProxyPreset('content', 'https://gh-proxy.org/')">gh-proxy.org</van-tag>
        <van-tag plain type="primary" @click="setProxyPreset('download', 'https://down.ksx.qzz.io/')">down.ksx.qzz.io</van-tag>
      </div>
    </van-cell-group>
  </div>
</template>

<style scoped>
.proxy-presets {
  display: flex;
  gap: 8px;
  padding: 8px 16px 12px;
}
</style>
