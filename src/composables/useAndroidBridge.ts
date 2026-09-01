// Android WebView 原生桥接：把主题同步给原生壳（控制状态栏/导航栏）
// 注意：根元素 data-theme 由 store 的 watch 统一维护，这里只负责与原生壳的双向同步。
import { watch } from 'vue'
import type { AppState } from '@/stores'

interface AndroidBridgeApi {
  setTheme?(theme: string): void
}

declare global {
  interface Window {
    AndroidBridge?: AndroidBridgeApi
  }
}

function nativeReady() {
  return typeof window !== 'undefined' && !!window.AndroidBridge?.setTheme
}

export function initAndroidBridge(state: AppState) {
  // 仅当运行在原生壳内时启用桥接
  if (!nativeReady()) return

  // 首次加载：把 Web 侧持久化的主题同步给原生壳（WebView 窗口配色默认偏浅）
  try {
    window.AndroidBridge?.setTheme?.(state.theme)
  } catch {
    /* ignore */
  }

  // 用户切换主题时同步给原生壳
  watch(
    () => state.theme,
    (v) => {
      try {
        window.AndroidBridge?.setTheme?.(v)
      } catch {
        /* ignore */
      }
    },
  )
}
