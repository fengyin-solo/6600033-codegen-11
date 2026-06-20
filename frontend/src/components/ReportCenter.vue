<template>
  <div class="h-full flex flex-col">
    <div class="flex items-center justify-between mb-4">
      <div>
        <h2 class="text-xl font-bold text-cyan-400">实验报告中心</h2>
        <p class="text-sm text-slate-500 mt-1">自动汇总模拟结果、关键指标和检验结论，便于分享分析结果</p>
      </div>
      <button @click="onNewReport" :disabled="!store.result"
        class="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed rounded text-sm font-bold transition-colors">
        + 生成新报告
      </button>
    </div>

    <div class="flex gap-4 flex-1 min-h-0">
      <div class="w-80 flex-shrink-0 bg-slate-800 rounded-lg border border-slate-700 flex flex-col">
        <div class="p-3 border-b border-slate-700">
          <h3 class="text-sm font-bold text-slate-400">报告列表</h3>
          <p class="text-xs text-slate-500 mt-1">共 {{ store.sortedReports.length }} 份报告</p>
        </div>
        <div class="flex-1 overflow-y-auto">
          <div v-if="store.sortedReports.length === 0" class="p-6 text-center">
            <div class="text-4xl mb-3">📊</div>
            <p class="text-slate-500 text-sm">暂无报告</p>
            <p class="text-slate-600 text-xs mt-1">完成模拟后可生成实验报告</p>
          </div>
          <div v-for="r in store.sortedReports" :key="r.id"
            @click="store.setCurrentReport(r.id)"
            :class="['p-3 border-b border-slate-700/50 cursor-pointer transition-all hover:bg-slate-700/30', store.currentReportId === r.id ? 'bg-cyan-900/20 border-l-4 border-l-cyan-500' : '']">
            <div class="font-bold text-sm text-slate-200 truncate">{{ r.title }}</div>
            <div class="text-xs text-slate-500 mt-1">{{ r.scenario.name }} · {{ r.iterations }} 次迭代</div>
            <div class="flex items-center justify-between mt-2">
              <span class="text-xs text-slate-600">{{ formatDate(r.createdAt) }}</span>
              <div class="flex items-center gap-1">
                <span v-if="r.testResult" class="text-xs px-2 py-0.5 rounded"
                  :class="r.testResult.significant ? 'bg-red-900/50 text-red-400' : 'bg-green-900/50 text-green-400'">
                  {{ r.testResult.significant ? '显著' : '不显著' }}
                </span>
                <button @click.stop="onDelete(r.id)" class="text-slate-500 hover:text-red-400 text-xs p-1">
                  🗑
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="flex-1 min-w-0 bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
        <ReportPreview v-if="store.currentReport" :report="store.currentReport"
          @share="onShare" @download="onDownload" />
        <div v-else class="h-full flex items-center justify-center">
          <div class="text-center">
            <div class="text-6xl mb-4">📈</div>
            <p class="text-slate-500">选择一份报告查看详情</p>
            <p class="text-slate-600 text-sm mt-2">或从模拟页面生成新的实验报告</p>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showNewReportModal" class="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
      @click.self="showNewReportModal = false">
      <div class="bg-slate-800 rounded-lg border border-slate-700 w-full max-w-md p-6">
        <h3 class="text-lg font-bold text-cyan-400 mb-4">生成实验报告</h3>
        <div class="space-y-4">
          <div>
            <label class="text-xs text-slate-500 block mb-1">报告标题</label>
            <input v-model="newReportTitle" type="text"
              class="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-sm focus:outline-none focus:border-cyan-500"
              placeholder="输入报告标题" />
          </div>
          <div>
            <label class="text-xs text-slate-500 block mb-1">备注说明（可选）</label>
            <textarea v-model="newReportNotes" rows="3"
              class="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-sm focus:outline-none focus:border-cyan-500 resize-none"
              placeholder="添加实验备注或分析说明..."></textarea>
          </div>
          <div v-if="store.testResult" class="bg-slate-900 rounded p-3 text-sm">
            <div class="text-slate-400 mb-1">包含内容：</div>
            <div class="text-slate-300 space-y-1">
              <div>✓ 蒙特卡洛模拟结果与收敛曲线</div>
              <div>✓ 样本分布直方图</div>
              <div>✓ 关键统计指标（均值、标准差、中位数等）</div>
              <div>✓ 假设检验结果与结论（T检验）</div>
            </div>
          </div>
          <div v-else class="bg-slate-900 rounded p-3 text-sm">
            <div class="text-slate-400 mb-1">包含内容：</div>
            <div class="text-slate-300 space-y-1">
              <div>✓ 蒙特卡洛模拟结果与收敛曲线</div>
              <div>✓ 样本分布直方图</div>
              <div>✓ 关键统计指标（均值、标准差、中位数等）</div>
              <div class="text-slate-500">○ （可选）执行T检验后将包含假设检验结论</div>
            </div>
          </div>
        </div>
        <div class="flex justify-end gap-3 mt-6">
          <button @click="showNewReportModal = false"
            class="px-4 py-2 text-sm text-slate-400 hover:text-slate-200">取消</button>
          <button @click="onConfirmGenerate"
            class="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 rounded text-sm font-bold">生成报告</button>
        </div>
      </div>
    </div>

    <div v-if="showShareModal" class="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
      @click.self="showShareModal = false">
      <div class="bg-slate-800 rounded-lg border border-slate-700 w-full max-w-lg p-6">
        <h3 class="text-lg font-bold text-cyan-400 mb-4">分享实验报告</h3>
        <div class="space-y-4">
          <div>
            <label class="text-xs text-slate-500 block mb-1">分享链接</label>
            <div class="flex gap-2">
              <input :value="shareLink" readonly
                class="flex-1 bg-slate-900 border border-slate-600 rounded px-3 py-2 text-xs font-mono text-slate-300 focus:outline-none" />
              <button @click="onCopyLink"
                class="px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded text-sm font-bold shrink-0">
                {{ copied ? '已复制 ✓' : '复制链接' }}
              </button>
            </div>
            <p class="text-xs text-slate-500 mt-2">
              💡 链接包含完整报告数据，接收方打开即可查看报告详情
            </p>
          </div>
          <div>
            <label class="text-xs text-slate-500 block mb-1">或导出 JSON 文件</label>
            <button @click="onDownloadCurrent"
              class="w-full px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded text-sm font-bold">
              📥 下载 JSON 报告文件
            </button>
          </div>
        </div>
        <div class="flex justify-end mt-6">
          <button @click="showShareModal = false"
            class="px-4 py-2 text-sm text-slate-400 hover:text-slate-200">关闭</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useMCStore } from '../store/mc'
import ReportPreview from './ReportPreview.vue'

const emit = defineEmits<{
  (e: 'navigateToSimulator'): void
}>()

const store = useMCStore()
const showNewReportModal = ref(false)
const showShareModal = ref(false)
const newReportTitle = ref('')
const newReportNotes = ref('')
const copied = ref(false)
const shareLink = ref('')

function formatDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

function onNewReport() {
  if (!store.result) return
  newReportTitle.value = `${store.currentScenario.name} - ${new Date().toLocaleString('zh-CN')}`
  newReportNotes.value = ''
  showNewReportModal.value = true
}

function onConfirmGenerate() {
  const report = store.generateReport(newReportTitle.value, newReportNotes.value)
  if (report) {
    store.saveReport(report)
  }
  showNewReportModal.value = false
}

function onDelete(id: string) {
  if (confirm('确定删除这份报告吗？此操作不可恢复。')) {
    store.deleteReport(id)
  }
}

function onShare() {
  if (store.currentReport) {
    shareLink.value = store.generateShareLink(store.currentReport.id)
    copied.value = false
    showShareModal.value = true
  }
}

function onDownload(id: string) {
  store.downloadReportJSON(id)
}

function onDownloadCurrent() {
  if (store.currentReport) {
    store.downloadReportJSON(store.currentReport.id)
  }
}

async function onCopyLink() {
  try {
    await navigator.clipboard.writeText(shareLink.value)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  } catch {
    const textarea = document.createElement('textarea')
    textarea.value = shareLink.value
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand('copy')
    document.body.removeChild(textarea)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  }
}

defineExpose({ onNewReport })
</script>
