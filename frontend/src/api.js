import {
  evaluateMock,
  getDemoScenario,
  getMockBatchRisk,
  getMockReports,
  getMockStats,
  scenarioForFileCount,
} from './mockData.js'

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

// The Round 1 submission is a static frontend mockup. Demo mode is therefore the
// default; set VITE_USE_MOCK=false to talk to the FastAPI backend instead.
export const DEMO_MODE = String(import.meta.env.VITE_USE_MOCK ?? 'true').toLowerCase() !== 'false'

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

const pendingReports = DEMO_MODE ? loadPendingReports() : []

function savePendingReports() {
  try {
    window.localStorage.setItem(PENDING_KEY, JSON.stringify(pendingReports))
  } catch {
    // Private browsing or storage is unavailable; keep the session copy only.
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

async function request(path, options = {}) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, options)
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError(0, 'Could not reach Khati. Check your connection and try again.')
  }

  if (!response.ok) {
    let details = null
    try {
      details = await response.json()
    } catch {
      details = null
    }
    const detail = details?.detail
    const message = Array.isArray(detail)
      ? detail.map((item) => item.msg).join(', ')
      : detail || `Request failed (${response.status}).`
    throw new ApiError(response.status, String(message), details)
  }

  if (response.status === 204) return null
  return response.json()
}

export async function analyzeImages(files, signal, scenarioKey) {
  if (DEMO_MODE) {
    const key = scenarioKey || scenarioForFileCount(files.length)
    await wait(scenarioKey ? 1400 : 1600 + Math.min(files.length, 5) * 220, signal)
    return getDemoScenario(key)
  }
  const formData = new FormData()
  files.forEach((file) => formData.append('images', file, file.name))
  return request('/analyze', { method: 'POST', body: formData, signal })
}

export async function evaluateExtracted(extracted) {
  if (DEMO_MODE) {
    await wait(500)
    return evaluateMock(extracted)
  }
  return request('/evaluate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ extracted }),
  })
}

export async function getReports(batchNo) {
  if (DEMO_MODE) {
    await wait(450)
    return getMockReports(batchNo)
  }
  const query = batchNo ? `?batch_no=${encodeURIComponent(batchNo)}` : ''
  return request(`/reports${query}`)
}

export async function createReport(payload) {
  if (DEMO_MODE) {
    if (payload.website && payload.website.trim()) return { status: 'ok' }

    const now = Date.now()
    const duplicate = pendingReports.some((item) => (
      (item.product_name || '').trim().toLowerCase() === payload.product_name.trim().toLowerCase()
      && (item.batch_no || '').trim().toLowerCase() === (payload.batch_no || '').trim().toLowerCase()
      && now - new Date(item.created_at).getTime() < DAY_MS
    ))
    if (duplicate) {
      throw new ApiError(409, 'You already reported this product and batch recently')
    }

    await wait(650)
    const report = {
      id: now,
      ...payload,
      product_name: payload.product_name.trim(),
      batch_no: payload.batch_no?.trim() || null,
      note: payload.note?.trim() || null,
      website: undefined,
      created_at: new Date(now).toISOString(),
      is_demo: false,
      status: 'pending',
    }
    pendingReports.push(report)
    savePendingReports()
    return report
  }

  return request('/reports', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export async function getBatchRisk(batchNo) {
  if (!batchNo || !batchNo.trim()) return null
  if (DEMO_MODE) {
    await wait(250)
    return getMockBatchRisk(batchNo)
  }
  return request(`/batches/${encodeURIComponent(batchNo.trim())}`)
}

export async function getStats() {
  if (DEMO_MODE) {
    await wait(500)
    return getMockStats(pendingReports.length)
  }
  return request('/stats')
}

export function getDemoPendingCount() {
  return pendingReports.length
}
