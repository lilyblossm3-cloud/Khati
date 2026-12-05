import {
  evaluateMock,
  getDemoScenario,
  getMockBatchRisk,
  getMockReports,
  getMockStats,
  scenarioForFileCount,
} from './mockData.js'

export const DEMO_MODE = true

const PENDING_KEY = 'khati_demo_pending_reports'
const DAY_MS = 24 * 60 * 60 * 1000

function loadPendingReports() {
  try {
    const raw = window.localStorage.getItem(PENDING_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'))
      return
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    function onAbort() {
      window.clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

export class ApiError extends Error {
  constructor(status, message, details = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

export async function analyzeImages(files, signal, scenarioKey) {
  const key = scenarioKey || scenarioForFileCount(files.length)
  await wait(scenarioKey ? 1400 : 1600 + Math.min(files.length, 5) * 220, signal)
  return getDemoScenario(key)
}

export async function evaluateExtracted(extracted) {
  await wait(500)
  return evaluateMock(extracted)
}

export async function getReports(batchNo) {
  await wait(450)
  return getMockReports(batchNo)
}

export async function createReport(payload) {
  if (payload.website && payload.website.trim()) return { status: 'ok' }

  await wait(250)
  const persist = () => persistReport(payload)
  return navigator.locks ? navigator.locks.request(PENDING_KEY, persist) : persist()
}

function persistReport(payload) {
  const pendingReports = loadPendingReports()
  const now = Date.now()
  const duplicate = pendingReports.some((item) => (
    (item.product_name || '').trim().toLowerCase() === payload.product_name.trim().toLowerCase()
    && (item.batch_no || '').trim().toLowerCase() === (payload.batch_no || '').trim().toLowerCase()
    && now - new Date(item.created_at).getTime() < DAY_MS
  ))
  if (duplicate) {
    throw new ApiError(409, 'You already reported this product and batch recently')
  }

  const report = {
    id: now,
    ...payload,
    product_name: payload.product_name.trim(),
    batch_no: payload.batch_no?.trim() || null,
    note: payload.note?.trim() || null,
    website: undefined,
    created_at: new Date(now).toISOString(),
    is_demo: true,
    status: 'pending',
  }
  pendingReports.push(report)
  window.localStorage.setItem(PENDING_KEY, JSON.stringify(pendingReports))
  return report
}

export async function getBatchRisk(batchNo) {
  if (!batchNo || !batchNo.trim()) return null
  await wait(250)
  return getMockBatchRisk(batchNo)
}

export async function getStats() {
  await wait(500)
  return getMockStats(loadPendingReports().length)
}

export function hasPendingReport(id) {
  return Boolean(id) && loadPendingReports().some(report => String(report.id) === id && report.status === 'pending')
}
