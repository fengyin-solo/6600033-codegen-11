<template>
  <div class="h-full flex flex-col">
    <div class="p-4 border-b border-slate-700 flex items-start justify-between">
      <div class="flex-1">
        <h3 class="text-lg font-bold text-cyan-400">{{ report.title }}</h3>
        <div class="flex items-center gap-3 mt-2 text-xs text-slate-500">
          <span>📁 {{ report.scenario.name }}</span>
          <span>🔢 {{ report.iterations }} 次迭代</span>
          <span>🕒 {{ formatDate(report.createdAt) }}</span>
          <span v-if="report.testResult" class="px-2 py-0.5 rounded"
            :class="report.testResult.significant ? 'bg-red-900/50 text-red-400' : 'bg-green-900/50 text-green-400'">
            {{ report.testResult.significant ? '显著差异' : '无显著差异' }}
          </span>
        </div>
        <p v-if="report.notes" class="text-sm text-slate-400 mt-2 bg-slate-900/50 rounded p-2 italic">
          💡 {{ report.notes }}
        </p>
      </div>
      <div class="flex items-center gap-2 ml-4 shrink-0">
        <button @click="$emit('download', report.id)"
          class="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 rounded text-xs font-bold transition-colors">
          📥 导出
        </button>
        <button @click="$emit('share')"
          class="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 rounded text-xs font-bold transition-colors">
          🔗 分享
        </button>
      </div>
    </div>

    <div class="flex-1 overflow-y-auto p-4 space-y-4">
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="bg-slate-900 rounded-lg p-3 border border-slate-700">
          <div class="text-xs text-slate-500 mb-1">估算值</div>
          <div class="text-lg font-bold font-mono text-cyan-400">{{ report.simulationResult.estimate.toFixed(6) }}</div>
        </div>
        <div v-if="report.simulationResult.trueValue !== undefined" class="bg-slate-900 rounded-lg p-3 border border-slate-700">
          <div class="text-xs text-slate-500 mb-1">真实值</div>
          <div class="text-lg font-bold font-mono text-green-400">{{ report.simulationResult.trueValue.toFixed(6) }}</div>
        </div>
        <div v-if="report.simulationResult.error !== undefined" class="bg-slate-900 rounded-lg p-3 border border-slate-700">
          <div class="text-xs text-slate-500 mb-1">误差</div>
          <div class="text-lg font-bold font-mono text-orange-400">{{ report.simulationResult.error.toFixed(6) }}</div>
        </div>
        <div class="bg-slate-900 rounded-lg p-3 border border-slate-700">
          <div class="text-xs text-slate-500 mb-1">迭代次数</div>
          <div class="text-lg font-bold font-mono text-slate-300">{{ report.iterations }}</div>
        </div>
      </div>

      <div class="bg-slate-900 rounded-lg p-4 border border-slate-700">
        <h4 class="text-sm font-bold text-slate-400 mb-3">📊 关键统计指标</h4>
        <div class="grid grid-cols-3 md:grid-cols-7 gap-3">
          <div class="text-center">
            <div class="text-xs text-slate-500 mb-1">均值</div>
            <div class="font-mono text-cyan-400 font-bold">{{ report.simulationResult.keyMetrics.mean.toFixed(4) }}</div>
          </div>
          <div class="text-center">
            <div class="text-xs text-slate-500 mb-1">标准差</div>
            <div class="font-mono text-cyan-400 font-bold">{{ report.simulationResult.keyMetrics.std.toFixed(4) }}</div>
          </div>
          <div class="text-center">
            <div class="text-xs text-slate-500 mb-1">中位数</div>
            <div class="font-mono text-cyan-400 font-bold">{{ report.simulationResult.keyMetrics.median.toFixed(4) }}</div>
          </div>
          <div class="text-center">
            <div class="text-xs text-slate-500 mb-1">最小值</div>
            <div class="font-mono text-blue-400 font-bold">{{ report.simulationResult.keyMetrics.min.toFixed(4) }}</div>
          </div>
          <div class="text-center">
            <div class="text-xs text-slate-500 mb-1">最大值</div>
            <div class="font-mono text-blue-400 font-bold">{{ report.simulationResult.keyMetrics.max.toFixed(4) }}</div>
          </div>
          <div class="text-center">
            <div class="text-xs text-slate-500 mb-1">Q1</div>
            <div class="font-mono text-purple-400 font-bold">{{ report.simulationResult.keyMetrics.q1.toFixed(4) }}</div>
          </div>
          <div class="text-center">
            <div class="text-xs text-slate-500 mb-1">Q3</div>
            <div class="font-mono text-purple-400 font-bold">{{ report.simulationResult.keyMetrics.q3.toFixed(4) }}</div>
          </div>
        </div>
      </div>

      <div class="bg-slate-900 rounded-lg p-4 border border-slate-700">
        <h4 class="text-sm font-bold text-slate-400 mb-3">📈 收敛过程</h4>
        <div ref="convergenceRef" class="w-full rounded" style="height: 240px; background: #0f172a;"></div>
      </div>

      <div class="bg-slate-900 rounded-lg p-4 border border-slate-700">
        <h4 class="text-sm font-bold text-slate-400 mb-3">📊 样本分布直方图</h4>
        <div ref="histogramRef" class="w-full rounded" style="height: 220px; background: #0f172a;"></div>
      </div>

      <div v-if="report.scenario.params && Object.keys(report.scenario.params).length > 0"
        class="bg-slate-900 rounded-lg p-4 border border-slate-700">
        <h4 class="text-sm font-bold text-slate-400 mb-3">⚙️ 模拟参数</h4>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div v-for="(v, k) in report.scenario.params" :key="k" class="bg-slate-800 rounded p-2">
            <div class="text-xs text-slate-500">{{ k }}</div>
            <div class="font-mono text-cyan-400 font-bold text-sm">{{ v }}</div>
          </div>
        </div>
      </div>

      <div v-if="report.testResult" class="bg-slate-900 rounded-lg p-4 border border-slate-700">
        <h4 class="text-sm font-bold text-slate-400 mb-3">🔬 假设检验结果（{{ report.testResult.testType }}）</h4>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <div class="bg-slate-800 rounded p-3 text-center">
            <div class="text-xs text-slate-500 mb-1">统计量 t</div>
            <div class="font-mono text-cyan-400 font-bold">{{ report.testResult.statistic }}</div>
          </div>
          <div class="bg-slate-800 rounded p-3 text-center">
            <div class="text-xs text-slate-500 mb-1">p 值</div>
            <div class="font-mono font-bold"
              :class="report.testResult.significant ? 'text-red-400' : 'text-green-400'">
              {{ report.testResult.pValue }}
            </div>
          </div>
          <div class="bg-slate-800 rounded p-3 text-center">
            <div class="text-xs text-slate-500 mb-1">自由度 df</div>
            <div class="font-mono text-slate-300 font-bold">{{ report.testResult.df }}</div>
          </div>
          <div class="bg-slate-800 rounded p-3 text-center">
            <div class="text-xs text-slate-500 mb-1">显著性水平 α</div>
            <div class="font-mono text-slate-300 font-bold">{{ report.testResult.alpha }}</div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3 mb-4">
          <div class="bg-slate-800 rounded p-3">
            <div class="text-xs text-slate-500 mb-2">样本组 A 统计</div>
            <div class="space-y-1 text-sm">
              <div class="flex justify-between">
                <span class="text-slate-400">样本量</span>
                <span class="font-mono text-slate-200">{{ report.testResult.group1Stats?.count }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-slate-400">均值</span>
                <span class="font-mono text-cyan-400">{{ report.testResult.group1Stats?.mean.toFixed(4) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-slate-400">标准差</span>
                <span class="font-mono text-cyan-400">{{ report.testResult.group1Stats?.std.toFixed(4) }}</span>
              </div>
            </div>
          </div>
          <div class="bg-slate-800 rounded p-3">
            <div class="text-xs text-slate-500 mb-2">样本组 B 统计</div>
            <div class="space-y-1 text-sm">
              <div class="flex justify-between">
                <span class="text-slate-400">样本量</span>
                <span class="font-mono text-slate-200">{{ report.testResult.group2Stats?.count }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-slate-400">均值</span>
                <span class="font-mono text-cyan-400">{{ report.testResult.group2Stats?.mean.toFixed(4) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-slate-400">标准差</span>
                <span class="font-mono text-cyan-400">{{ report.testResult.group2Stats?.std.toFixed(4) }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="bg-slate-800 rounded p-3 border-l-4"
          :class="report.testResult.significant ? 'border-l-red-500' : 'border-l-green-500'">
          <div class="text-xs text-slate-500 mb-1">📝 检验结论</div>
          <div class="text-sm text-slate-200">{{ report.testResult.conclusion }}</div>
        </div>

        <div class="mt-3">
          <div class="text-xs text-slate-500 mb-1">📋 原始数据</div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <div class="text-xs text-slate-500 mb-1">组 A: {{ report.testResult.group1Data.join(', ') }}</div>
            </div>
            <div>
              <div class="text-xs text-slate-500 mb-1">组 B: {{ report.testResult.group2Data.join(', ') }}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="bg-slate-900/50 rounded-lg p-3 border border-slate-700/50 text-xs text-slate-600 font-mono">
        报告 ID: {{ report.id }} | 生成时间: {{ report.createdAt }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import * as echarts from 'echarts'
import type { ExperimentReport } from '../store/mc'

const props = defineProps<{
  report: ExperimentReport
}>()

defineEmits<{
  (e: 'share'): void
  (e: 'download', id: string): void
}>()

const convergenceRef = ref<HTMLDivElement | null>(null)
const histogramRef = ref<HTMLDivElement | null>(null)
let convChart: echarts.ECharts | null = null
let histChart: echarts.ECharts | null = null

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('zh-CN')
}

function initCharts() {
  if (convergenceRef.value) {
    convChart = echarts.init(convergenceRef.value, 'dark')
    updateConvergenceChart()
  }
  if (histogramRef.value) {
    histChart = echarts.init(histogramRef.value, 'dark')
    updateHistogramChart()
  }
}

function updateConvergenceChart() {
  if (!convChart) return
  const data = props.report.simulationResult.convergenceData
  convChart.setOption({
    backgroundColor: '#0f172a',
    grid: { top: 20, bottom: 35, left: 65, right: 20 },
    xAxis: { type: 'value', axisLabel: { color: '#94a3b8', fontSize: 10 } },
    yAxis: { type: 'value', axisLabel: { color: '#94a3b8', fontSize: 10 } },
    series: [{
      type: 'line',
      data,
      smooth: true,
      lineStyle: { color: '#06b6d4', width: 2 },
      areaStyle: { color: 'rgba(6,182,212,0.1)' },
      symbol: 'none'
    }],
    tooltip: { trigger: 'axis', backgroundColor: '#1e293b', borderColor: '#475569' }
  })
}

function updateHistogramChart() {
  if (!histChart) return
  const hdata = props.report.simulationResult.histogramData
  histChart.setOption({
    backgroundColor: '#0f172a',
    grid: { top: 15, bottom: 40, left: 55, right: 15 },
    xAxis: {
      type: 'category',
      data: hdata.xAxis,
      axisLabel: { color: '#94a3b8', fontSize: 9, rotate: 30 }
    },
    yAxis: { type: 'value', axisLabel: { color: '#94a3b8', fontSize: 10 } },
    series: [{
      type: 'bar',
      data: hdata.data,
      itemStyle: { color: '#8b5cf6' }
    }],
    tooltip: { trigger: 'axis', backgroundColor: '#1e293b', borderColor: '#475569' }
  })
}

function handleResize() {
  convChart?.resize()
  histChart?.resize()
}

watch(() => props.report.id, () => {
  updateConvergenceChart()
  updateHistogramChart()
})

onMounted(() => {
  initCharts()
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  convChart?.dispose()
  histChart?.dispose()
})
</script>
