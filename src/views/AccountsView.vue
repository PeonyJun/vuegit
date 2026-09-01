<script setup lang="ts">
import { useRouter } from 'vue-router'
import { showConfirmDialog, showToast } from 'vant'
import { useStore } from '@/stores'
import TopBarMenu from '@/components/TopBarMenu.vue'

const router = useRouter()
const store = useStore()

function switchTo(accountId: string) {
  store.setActiveAccount(accountId)
  showToast('已切换')
}

async function removeAccount(account: { id: string; name: string }) {
  await showConfirmDialog({
    title: '删除账号',
    message: `确定删除账号「${account.name}」？`,
    confirmButtonText: '删除',
  })
  store.removeAccount(account.id)
  showToast('已删除')
}

function goLogin() {
  router.push('/login')
}
</script>

<template>
  <div class="page">
    <TopBarMenu title="账号管理" />
    <van-cell-group inset>
      <van-cell
        v-for="acc in store.state.accounts"
        :key="acc.id"
        center
        :title="acc.name || acc.login"
        :label="'@' + acc.login"
        clickable
        @click="switchTo(acc.id)"
      >
        <template #icon>
          <van-image round width="32" height="32" :src="acc.avatar" class="acc-avatar" />
        </template>
        <template #right-icon>
          <div class="acc-right">
            <van-tag v-if="acc.id === store.state.activeAccountId" type="success" plain>
              当前
            </van-tag>
            <van-icon
              v-else
              name="cross"
              class="del-icon"
              @click.stop="removeAccount(acc)"
            />
          </div>
        </template>
      </van-cell>
    </van-cell-group>

    <van-button class="add-btn" round block icon="plus" @click="goLogin">
      添加账号 / 登录
    </van-button>
  </div>
</template>

<style scoped>
.acc-avatar {
  margin-right: 12px;
}
.acc-right {
  display: flex;
  align-items: center;
  gap: 8px;
}
.del-icon {
  color: var(--app-danger);
  font-size: 18px;
}
.add-btn {
  margin-top: 16px;
  width: calc(100% - 32px);
  margin-left: 16px;
}
</style>
