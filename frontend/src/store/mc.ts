import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface MCScenario {
  id: string
  name: string
  description: string
  params: Record<string, number>
  category: string
}

export interface MCResult {
  scenario: string
  iterations: number
  estimate: number
  trueValue?: number
  error?: number
  samples: number[]
  convergence: number[]
}

export interface HypTestResult {
  testType: string
  statistic: number
  pValue: number
  significant: boolean
  alpha: number
  df?: number
  group1Stats?: { mean: number; std: number; count: number }
  group2Stats?: { mean: number; std: number; count: number }
}

export interface KeyMetrics {
  mean: number
  std: number
  min: number
  max: number
  median: number
  q1: number
  q3: number
}

export interface ExperimentReport {
  id: string
  title: string
  createdAt: string
  scenario: MCScenario
  iterations: number
  simulationResult: {
    estimate: number
    trueValue?: number
    error?: number
    keyMetrics: KeyMetrics
    convergenceData: [number, number][]
    histogramData: { xAxis: number[]; data: number[] }
  }
  testResult?: HypTestResult & {
    conclusion: string
    group1Data: number[]
    group2Data: number[]
  }
  notes?: string
}

function calculateKeyMetrics(samples: number[]): KeyMetrics {
  const sorted = [...samples].sort((a, b) => a - b)
  const n = sorted.length
  const mean = sorted.reduce((a, b) => a + b, 0) / n
  const std = Math.sqrt(sorted.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1 || 1))
  const min = sorted[0]
  const max = sorted[n - 1]
  const median = n % 2 === 0 ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2 : sorted[(n - 1) / 2]
  const q1 = sorted[Math.floor(n * 0.25)]
  const q3 = sorted[Math.floor(n * 0.75)]
  return { mean, std, min, max, median, q1, q3 }
}

function generateId(): string {
  return 'rpt_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 6)
}

function normalRandom(): number {
  let u = 0, v = 0
  while (u === 0) u = Math.random()
  while (v === 0) v = Math.random()
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v)
}

function runMC(scenario: MCScenario, n: number): MCResult {
  const samples: number[] = []
  const convergence: number[] = []

  if (scenario.id === 'pi') {
    let inside = 0
    for (let i = 0; i < n; i++) {
      const x = Math.random() * 2 - 1, y = Math.random() * 2 - 1
      if (x * x + y * y <= 1) inside++
      samples.push(x * x + y * y <= 1 ? 1 : 0)
      convergence.push((inside / (i + 1)) * 4)
    }
    const estimate = (inside / n) * 4
    return { scenario: 'pi', iterations: n, estimate, trueValue: Math.PI, error: Math.abs(estimate - Math.PI), samples, convergence }
  }
  if (scenario.id === 'brownian') {
    let pos = 0
    const dt = scenario.params.dt || 0.01
    for (let i = 0; i < n; i++) { pos += normalRandom() * Math.sqrt(dt); samples.push(pos) }
    convergence.push(...samples.slice(0, 200))
    return { scenario: 'brownian', iterations: n, estimate: pos, samples, convergence }
  }
  if (scenario.id === 'option') {
    const { S0 = 100, K = 105, r = 0.05, sigma = 0.2, T = 1 } = scenario.params
    let payoffSum = 0
    for (let i = 0; i < n; i++) {
      const ST = S0 * Math.exp((r - 0.5 * sigma * sigma) * T + sigma * Math.sqrt(T) * normalRandom())
      const p = Math.max(ST - K, 0); payoffSum += p; samples.push(p)
      if ((i + 1) % 50 === 0) convergence.push((payoffSum / (i + 1)) * Math.exp(-r * T))
    }
    return { scenario: 'option', iterations: n, estimate: (payoffSum / n) * Math.exp(-r * T), samples, convergence }
  }
  if (scenario.id === 'random_walk') {
    let pos = 0
    for (let i = 0; i < n; i++) { pos += Math.random() > 0.5 ? 1 : -1; samples.push(pos) }
    convergence.push(...samples.slice(0, 200))
    return { scenario: 'random_walk', iterations: n, estimate: pos, samples, convergence }
  }
  if (scenario.id === 'diffusion') {
    const { D = 1, dt = 0.01 } = scenario.params
    let x = 0, y = 0
    for (let i = 0; i < n; i++) {
      x += normalRandom() * Math.sqrt(2 * D * dt); y += normalRandom() * Math.sqrt(2 * D * dt)
      samples.push(Math.sqrt(x * x + y * y))
    }
    convergence.push(...samples.slice(0, 200))
    return { scenario: 'diffusion', iterations: n, estimate: Math.sqrt(x * x + y * y), samples, convergence }
  }
  // gambler
  const { p = 0.45, bankroll = 50, goal = 100 } = scenario.params
  let ruinCount = 0
  for (let i = 0; i < n; i++) {
    let money = bankroll
    let steps = 0
    while (money > 0 && money < goal && steps < 10000) { money += Math.random() < p ? 1 : -1; steps++ }
    if (money <= 0) ruinCount++
    samples.push(money <= 0 ? 0 : 1)
    convergence.push(ruinCount / (i + 1))
  }
  return { scenario: 'gambler', iterations: n, estimate: ruinCount / n, samples, convergence }
}

export const SCENARIOS: MCScenario[] = [
  { id: 'pi', name: '圆周率π估算', description: '随机投点估算π值，观察收敛过程', params: {}, category: '基础' },
  { id: 'brownian', name: '布朗运动模拟', description: '粒子热运动随机路径模拟', params: { dt: 0.01 }, category: '物理' },
  { id: 'option', name: '欧式期权定价', description: 'Black-Scholes期权价格蒙特卡洛估算', params: { S0: 100, K: 105, r: 0.05, sigma: 0.2, T: 1 }, category: '金融' },
  { id: 'random_walk', name: '随机游走', description: '一维离散随机游走轨迹模拟', params: {}, category: '基础' },
  { id: 'diffusion', name: '粒子扩散', description: '二维粒子随机扩散位移分析', params: { D: 1, dt: 0.01 }, category: '物理' },
  { id: 'gambler', name: '赌徒破产', description: '不利赌局下资金耗尽概率估算', params: { p: 0.45, bankroll: 50, goal: 100 }, category: '概率' }
]

const STORAGE_KEY = 'mc_experiment_reports'

function loadReports(): ExperimentReport[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY)
    return data ? JSON.parse(data) : []
  } catch {
    return []
  }
}

export const useMCStore = defineStore('mc', () => {
  const currentScenario = ref<MCScenario>(SCENARIOS[0])
  const iterations = ref(1000)
  const result = ref<MCResult | null>(null)
  const testResult = ref<HypTestResult | null>(null)
  const isRunning = ref(false)
  const lastTestData = ref<{ group1: number[]; group2: number[] } | null>(null)
  const reports = ref<ExperimentReport[]>(loadReports())
  const currentReportId = ref<string | null>(null)

  function persistReports() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reports.value))
  }

  function runSimulation() {
    isRunning.value = true
    setTimeout(() => { result.value = runMC(currentScenario.value, iterations.value); isRunning.value = false }, 10)
  }

  function runTest(g1: number[], g2: number[]) {
    const n1 = g1.length, n2 = g2.length
    const m1 = g1.reduce((a, b) => a + b, 0) / n1
    const m2 = g2.reduce((a, b) => a + b, 0) / n2
    const v1 = g1.reduce((s, x) => s + (x - m1) ** 2, 0) / (n1 - 1)
    const v2 = g2.reduce((s, x) => s + (x - m2) ** 2, 0) / (n2 - 1)
    const se = Math.sqrt(v1 / n1 + v2 / n2)
    const t = (m1 - m2) / se
    const df = Math.round((v1 / n1 + v2 / n2) ** 2 / ((v1 / n1) ** 2 / (n1 - 1) + (v2 / n2) ** 2 / (n2 - 1)))
    const pValue = 2 * (1 - Math.min(0.9999, Math.abs(t) / (Math.abs(t) + Math.sqrt(df))))
    lastTestData.value = { group1: g1, group2: g2 }
    testResult.value = {
      testType: 'Welch T检验',
      statistic: Math.round(t * 1000) / 1000,
      pValue: Math.round(pValue * 10000) / 10000,
      significant: pValue < 0.05,
      alpha: 0.05,
      df,
      group1Stats: { mean: m1, std: Math.sqrt(v1), count: n1 },
      group2Stats: { mean: m2, std: Math.sqrt(v2), count: n2 }
    }
  }

  function setScenario(s: MCScenario) { currentScenario.value = s; result.value = null }

  const convergenceData = computed(() => {
    if (!result.value) return [] as [number, number][]
    return result.value.convergence.slice(0, 200).map((v, i): [number, number] => [i, Math.round(v * 100000) / 100000])
  })

  const histogramData = computed(() => {
    if (!result.value) return { xAxis: [] as number[], data: [] as number[] }
    const s = result.value.samples.slice(0, 1000)
    const mn = Math.min(...s), mx = Math.max(...s)
    const bins = 20, bs = (mx - mn) / bins || 1
    const counts = new Array(bins).fill(0)
    s.forEach(v => { counts[Math.min(bins - 1, Math.floor((v - mn) / bs))]++ })
    return { xAxis: Array.from({ length: bins }, (_, i) => Math.round((mn + i * bs) * 100) / 100), data: counts }
  })

  const currentReport = computed(() => {
    if (!currentReportId.value) return null
    return reports.value.find(r => r.id === currentReportId.value) || null
  })

  const sortedReports = computed(() => {
    return [...reports.value].sort((a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
  })

  function generateReport(title?: string, notes?: string): ExperimentReport | null {
    if (!result.value) return null
    const keyMetrics = calculateKeyMetrics(result.value.samples)
    const report: ExperimentReport = {
      id: generateId(),
      title: title || `${currentScenario.value.name} - ${new Date().toLocaleString('zh-CN')}`,
      createdAt: new Date().toISOString(),
      scenario: { ...currentScenario.value },
      iterations: iterations.value,
      simulationResult: {
        estimate: result.value.estimate,
        trueValue: result.value.trueValue,
        error: result.value.error,
        keyMetrics,
        convergenceData: convergenceData.value.slice(),
        histogramData: JSON.parse(JSON.stringify(histogramData.value))
      },
      notes
    }
    if (testResult.value && lastTestData.value) {
      const conclusion = testResult.value.significant
        ? `在显著性水平 α=${testResult.value.alpha} 下，两组样本存在统计学显著差异（p=${testResult.value.pValue} < 0.05），拒绝原假设。`
        : `在显著性水平 α=${testResult.value.alpha} 下，两组样本无统计学显著差异（p=${testResult.value.pValue} ≥ 0.05），不拒绝原假设。`
      report.testResult = {
        ...testResult.value,
        conclusion,
        group1Data: lastTestData.value.group1.slice(),
        group2Data: lastTestData.value.group2.slice()
      }
    }
    return report
  }

  function saveReport(report: ExperimentReport) {
    reports.value.push(report)
    persistReports()
    currentReportId.value = report.id
  }

  function deleteReport(id: string) {
    const idx = reports.value.findIndex(r => r.id === id)
    if (idx !== -1) {
      reports.value.splice(idx, 1)
      persistReports()
      if (currentReportId.value === id) currentReportId.value = null
    }
  }

  function exportReportJSON(id: string): string | null {
    const report = reports.value.find(r => r.id === id)
    if (!report) return null
    return JSON.stringify(report, null, 2)
  }

  function downloadReportJSON(id: string) {
    const json = exportReportJSON(id)
    if (!json) return
    const report = reports.value.find(r => r.id === id)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `experiment-report-${report?.id || id}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  function generateShareLink(id: string): string {
    const report = reports.value.find(r => r.id === id)
    if (!report) return ''
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(report))))
    return `${window.location.origin}${window.location.pathname}?share=${encoded}`
  }

  function loadReportFromShare(encoded: string): ExperimentReport | null {
    try {
      const json = decodeURIComponent(escape(atob(encoded)))
      const report = JSON.parse(json) as ExperimentReport
      if (report && report.id && report.scenario) return report
    } catch {
      return null
    }
    return null
  }

  function setCurrentReport(id: string | null) {
    currentReportId.value = id
  }

  return {
    currentScenario, iterations, result, testResult, isRunning,
    reports, currentReportId, currentReport, sortedReports, lastTestData,
    convergenceData, histogramData,
    runSimulation, runTest, setScenario,
    generateReport, saveReport, deleteReport,
    exportReportJSON, downloadReportJSON,
    generateShareLink, loadReportFromShare,
    setCurrentReport
  }
})
