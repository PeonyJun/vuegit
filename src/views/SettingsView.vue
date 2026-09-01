<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()
</script>

<template>
  <div class="settings">
    <van-nav-bar title="设置" left-arrow @click-left="router.back()" />

    <div class="sec">
      <div class="sec-title">数据与代理</div>
      <van-cell-group inset>
        <van-cell title="仓库排序" icon="sort" is-link @click="router.push('/settings/sort')" />
        <van-cell title="网络代理" icon="shield-o" is-link @click="router.push('/settings/proxy')" />
      </van-cell-group>
    </div>

    <div class="sec">
      <div class="sec-title">界面</div>
      <van-cell-group inset>
        <van-cell
          title="文件与文件夹布局"
          icon="apps-o"
          is-link
          @click="router.push('/settings/layout')"
        />
        <van-cell
          title="长按菜单配置"
          icon="ellipsis"
          is-link
          @click="router.push('/settings/menu')"
        />
      </van-cell-group>
    </div>
  </div>
</template>

<style scoped>
.settings {
  min-height: 100vh;
  background: var(--app-bg);
  padding-bottom: 40px;
}
.sec {
  padding: 16px 0 4px;
}
.sec-title {
  padding: 0 24px 10px;
  font-size: 13px;
  color: var(--app-text-sub);
  letter-spacing: 1px;
}
</style>
