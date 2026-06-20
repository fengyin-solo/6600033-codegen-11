<template>
  <div class="min-h-screen bg-slate-900 text-slate-200 flex flex-col">
    <header class="border-b border-slate-700 px-6 py-4">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-cyan-400">蒙特卡洛模拟与统计假设检验平台</h1>
          <p class="text-sm text-slate-500 mt-1">随机采样模拟 · 6种MC场景 · 假设检验 · 置信区间可视化</p>
        </div>
        <div class="flex items-center gap-2">
          <button v-if="activeTab === 'simulator' && store.result"
            @click="onQuickGenerateReport"
            class="px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded text-sm font-bold transition-colors">
            📄 生成报告
          </button>
        </div>
      </div>
      <div class="flex gap-1 mt-4">
        <button @click="activeTab = 'simulator'"
          :class="['px-4 py-2 rounded-t text-sm font-bold transition-colors', activeTab === 'simulator' ? 'bg-slate-800 text-cyan-400 border-t border-l border-r border-slate-700' : 'text-slate-400 hover:text-slate-200']">
          🎯 模拟实验
        </button>
        <button @click="activeTab = 'reports'"
          :class="['px-4 py-2 rounded-t text-sm font-bold transition-colors relative', activeTab === 'reports' ? 'bg-slate-800 text-cyan-400 border-t border-l border-r border-slate-700' : 'text-slate-400 hover:text-slate-200']">
          📊 报告中心
          <span v-if="store.sortedReports.length > 0"
            class="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-purple-600 rounded-full text-xs flex items-center justify-center text-white font-bold">
            {{ store.sortedReports.length > 99 ? '99+' : store.sortedReports.length }}
          </span>
        </button>
      </div>
    </header>

    <main class="flex-1 p-4 bg-slate-800">
      <div v-show="activeTab === 'simulator'" class="h-full">
        <SimulatorView />
      </div>
      <div v-show="activeTab === 'reports'" class="h-full" style="min-height: calc(100vh - 180px);">
        <ReportCenter ref="reportCenterRef" />
      </div>
    </main>

    <div v-if="sharedReport" class="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div class="bg-slate-800 rounded-lg border border-slate-700 w-full max-w-md p-6">
        <h3 class="text-lg font-bold text-cyan-400 mb-4">📨 收到分享的报告</h3>
        <div class="bg-slate-900 rounded p-4 mb-4">
          <div class="font-bold text-slate-200">{{ sharedReport.title }}</div>
          <div class="text-sm text-slate-500 mt-1">{{ sharedReport.scenario.name }} · {{ sharedReport.iterations }} 次迭代</div>
          <div class="text-xs text-slate-600 mt-2">{{ new Date(sharedReport.createdAt).toLocaleString('zh-CN') }}</div>
        </div>
        <p class="text-sm text-slate-400 mb-4">
          是否将这份报告保存到您的报告中心？
        </p>
        <div class="flex justify-end gap-3">
          <button @click="sharedReport = null"
            class="px-4 py-2 text-sm text-slate-400 hover:text-slate-200">忽略</button>
          <button @click="onSaveSharedReport"
            class="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 rounded text-sm font-bold">保存报告</button>
        </div>
      </div>
    </div>

    <div v-if="showToast" class="fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-800 border border-slate-700 rounded-lg px-6 py-3 shadow-xl z-50 flex items-center gap-2">
      <span class="text-green-400">✓</span>
      <span class="text-slate-200 text-sm">{{ toastMessage }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useMCStore, type ExperimentReport } from './store/mc'
import SimulatorView from './components/SimulatorView.vue'
import ReportCenter from './components/ReportCenter.vue'

const store = useMCStore()
const activeTab = ref<'simulator' | 'reports'>('simulator')
const reportCenterRef = ref<InstanceType<typeof ReportCenter> | null>(null)
const sharedReport = ref<ExperimentReport | null>(null)
const showToast = ref(false)
const toastMessage = ref('')

function showToastMsg(msg: string) {
  toastMessage.value = msg
  showToast.value = true
  setTimeout(() => { showToast.value = false }, 2500)
}

function onQuickGenerateReport() {
  if (reportCenterRef.value) {
    reportCenterRef.value.onNewReport()
  }
}

function onSaveSharedReport() {
  if (sharedReport.value) {
    const newReport = { ...sharedReport.value, id: 'rpt_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 6) }
    store.saveReport(newReport)
    activeTab.value = 'reports'
    sharedReport.value = null
    showToastMsg('报告已保存到报告中心')
  }
}

onMounted(() => {
  const params = new URLSearchParams(window.location.search)
  const shareData = params.get('share')
  if (shareData) {
    const report = store.loadReportFromShare(shareData)
    if (report) {
      sharedReport.value = report
      window.history.replaceState({}, document.title, window.location.pathname)
    }
  }
})
</script>
