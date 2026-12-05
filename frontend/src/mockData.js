// Demo data for the Round 1 static frontend mockup.
// All brands are fictional. Nothing here is a verified finding.

const DAY_MS = 24 * 60 * 60 * 1000

function isoDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function monthsFromToday(months, day = 15) {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setDate(day)
  date.setMonth(date.getMonth() + months)
  return isoDate(date)
}

function daysAgo(days) {
  return new Date(Date.now() - days * DAY_MS).toISOString()
}

function isoWeekKey(value) {
  const date = new Date(value)
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = utc.getUTCDay() || 7
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1))
  const week = Math.ceil((((utc - yearStart) / DAY_MS) + 1) / 7)
  return `${utc.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
}

function report(id, productName, batchNo, issueType, lat, lng, days) {
  return {
    id,
    product_name: productName,
    batch_no: batchNo,
    issue_type: issueType,
    lat,
    lng,
    note: null,
    created_at: daysAgo(days),
    is_demo: true,
    status: 'approved',
  }
}

const REPORTS = [
  // DEMO-B042 appears four times across Dhaka and Gazipur, so its batch level is "high".
  report(1, 'Padma Gold Soyabean Oil 1L', 'DEMO-B042', 'expired', 23.7806, 90.4076, 2),
  report(2, 'Padma Gold Soyabean Oil 1L', 'DEMO-B042', 'counterfeit_suspected', 23.7465, 90.376, 4),
  report(3, 'Padma Gold Soyabean Oil 1L', 'DEMO-B042', 'adulterated', 23.6238, 90.5, 6),
  report(4, 'Padma Gold Soyabean Oil 1L', 'DEMO-B042', 'expired', 23.9999, 90.4203, 9),

  report(5, 'Bhalobasha Baby Cereal 300g', 'BB-330', 'counterfeit_suspected', 24.3636, 88.6241, 7),
  report(6, 'Bhalobasha Baby Cereal 300g', 'BB-330', 'expired', 24.8465, 89.3773, 12),
  report(7, 'Bhalobasha Baby Cereal 300g', 'BB-330', 'other', 24.7471, 90.4203, 19),

  report(8, 'Meghna Milk Powder 500g', 'MG-771', 'expired', 24.8949, 91.8687, 8),
  report(9, 'Meghna Milk Powder 500g', 'MG-771', 'expired', 24.9045, 91.8611, 11),

  report(10, 'Shonar Bangla Mustard Oil 1L', 'SB-2026-09', 'other', 22.3569, 91.7832, 10),

  report(11, 'Rupali Turmeric Powder 200g', 'RT-118', 'adulterated', 22.8456, 89.5403, 13),
  report(12, 'Rupali Turmeric Powder 200g', 'RT-118', 'adulterated', 23.1664, 89.2081, 17),

  report(13, 'Aura Herbal Face Cream 50g', 'AH-54', 'counterfeit_suspected', 22.701, 90.3535, 15),
  report(14, 'Aura Herbal Face Cream 50g', 'AH-54', 'other', 23.8103, 90.4125, 21),

  report(15, 'Deshi Ghee 400g', 'DG-909', 'no_batch_info', 23.4607, 91.1809, 18),
  report(16, 'Deshi Ghee 400g', 'DG-909', 'expired', 24.7471, 90.4203, 24),

  report(17, 'Tinpata Tea 400g', 'TT-212', 'other', 24.8949, 91.8687, 22),
  report(18, 'Tinpata Tea 400g', 'TT-212', 'expired', 22.3569, 91.7832, 27),

  report(19, 'Sujon Atta 2kg', 'SA-601', 'adulterated', 25.7439, 89.2752, 26),
  report(20, 'Sujon Atta 2kg', 'SA-601', 'no_batch_info', 25.6217, 88.6354, 31),
]

const LEVEL_RANK = { none: 0, low: 1, medium: 2, high: 3 }

export function getMockReports(batchNo) {
  const rows = [...REPORTS].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  if (!batchNo) return structuredClone(rows)
  const target = batchNo.trim().toLowerCase()
  return structuredClone(rows.filter((item) => (item.batch_no || '').toLowerCase() === target))
}

export function getMockBatchRisk(batchNo) {
  if (!batchNo || !batchNo.trim()) return null
  const target = batchNo.trim().toLowerCase()
  const matches = REPORTS.filter((item) => (item.batch_no || '').toLowerCase() === target)
  const now = Date.now()
  const issueTypes = {}
  for (const item of matches) {
    issueTypes[item.issue_type] = (issueTypes[item.issue_type] || 0) + 1
  }
  const last30 = matches.filter((item) => now - new Date(item.created_at).getTime() <= 30 * DAY_MS).length
  const count = matches.length
  const level = count === 0 ? 'none' : count === 1 ? 'low' : count <= 3 ? 'medium' : 'high'
  return {
    batch_no: batchNo.trim(),
    report_count: count,
    last_30_days: last30,
    issue_types: issueTypes,
    level,
  }
}

export function getMockStats(pendingCount = 0) {
  const byIssueType = {}
  const byBatch = new Map()
  const byProduct = {}
  const byArea = new Map()
  const byWeek = {}

  for (const item of REPORTS) {
    byIssueType[item.issue_type] = (byIssueType[item.issue_type] || 0) + 1

    if (item.batch_no) {
      const batchKey = `${item.batch_no}::${item.product_name}`
      const batch = byBatch.get(batchKey) || { batch_no: item.batch_no, product_name: item.product_name, count: 0 }
      batch.count += 1
      byBatch.set(batchKey, batch)
    }

    byProduct[item.product_name] = (byProduct[item.product_name] || 0) + 1

    const areaKey = `${Number(item.lat).toFixed(2)}::${Number(item.lng).toFixed(2)}`
    const area = byArea.get(areaKey) || { lat: Number(Number(item.lat).toFixed(2)), lng: Number(Number(item.lng).toFixed(2)), count: 0 }
    area.count += 1
    byArea.set(areaKey, area)

    const week = isoWeekKey(item.created_at)
    byWeek[week] = (byWeek[week] || 0) + 1
  }

  return {
    total_reports: REPORTS.length,
    pending_reports: pendingCount,
    by_issue_type: byIssueType,
    top_batches: [...byBatch.values()].sort((a, b) => b.count - a.count).slice(0, 5),
    top_products: Object.entries(byProduct)
      .map(([product_name, count]) => ({ product_name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5),
    by_area: [...byArea.values()].sort((a, b) => b.count - a.count),
    by_week: Object.entries(byWeek)
      .map(([week, count]) => ({ week, count }))
      .sort((a, b) => a.week.localeCompare(b.week)),
  }
}

// -- Demo label readings -----------------------------------------------------

const MONTHS = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
  may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9,
  september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
}

const SHELF_LIFE = {
  oil: [6, 36],
  baby_food: [6, 30],
  spice: [6, 36],
  cosmetic: [6, 60],
}

const REASONS = {
  lowConfidence: (value) => `Low extraction confidence (${value.toFixed(2)}).`,
  bothDates: 'Both manufacture and expiry dates are missing or unreadable.',
  expired: (value) => `Product expired on ${value}.`,
  expiryBeforeMfg: (exp, mfg) => `Expiry date (${exp}) is before manufacture date (${mfg}).`,
  shelf: (months, category, min, max) => `Implausible shelf life (${months} months) for category '${category}' (expected ${min}-${max} months).`,
  noBatch: 'No batch number found.',
  noBsti: 'No BSTI mark visible; imported products may not carry one.',
  noExpiry: 'Expiry date not visible; expiration could not be verified.',
  allPassed: 'Sample dates and batch appear consistent.',
}

export function parseDate(value, isExpiry = false) {
  if (!value || typeof value !== 'string') return null
  const text = value.trim().replace(/[০-৯]/g, digit => String('০১২৩৪৫৬৭৮৯'.indexOf(digit))).replaceAll('/', '-').replaceAll('.', '-')
  let year
  let month
  let day

  let match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text)
  if (match) {
    year = Number(match[1]); month = Number(match[2]); day = Number(match[3])
  } else if ((match = /^(\d{4})-(\d{1,2})$/.exec(text))) {
    year = Number(match[1]); month = Number(match[2])
  } else if ((match = /^(\d{1,2})-(\d{4})$/.exec(text))) {
    month = Number(match[1]); year = Number(match[2])
  } else if ((match = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(text))) {
    day = Number(match[1]); month = Number(match[2]); year = Number(match[3])
  } else if ((match = /^(\d{1,2})-(\d{1,2})-(\d{2})$/.exec(text))) {
    day = Number(match[1]); month = Number(match[2])
    const yy = Number(match[3])
    year = yy <= 68 ? 2000 + yy : 1900 + yy
  } else if ((match = /^([A-Za-z]+)[,\s-]+(\d{4})$/.exec(value.trim()))) {
    month = MONTHS[match[1].toLowerCase()]; year = Number(match[2])
  } else if ((match = /^(\d{1,2})[\s/-]+([A-Za-z]+)[,\s-]+(\d{2,4})$/.exec(value.trim()))) {
    day = Number(match[1]); month = MONTHS[match[2].toLowerCase()]
    year = Number(match[3])
    if (String(match[3]).length === 2) year = year <= 68 ? 2000 + year : 1900 + year
  }

  if (!year || !month || month < 1 || month > 12 || year < 1900 || year > 2100) return null
  const daysInMonth = new Date(year, month, 0).getDate()
  const resolvedDay = day ?? (isExpiry ? daysInMonth : 1)
  if (resolvedDay < 1 || resolvedDay > daysInMonth) return null
  return new Date(year, month - 1, resolvedDay)
}

function shelfLifeMonths(mfg, exp) {
  let months = (exp.getFullYear() - mfg.getFullYear()) * 12 + (exp.getMonth() - mfg.getMonth())
  if (months === 1 && (exp - mfg) / DAY_MS < 25) months = 0
  return months
}

export function evaluateMock(extracted) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const mfg = parseDate(extracted?.mfg_date, false)
  const exp = parseDate(extracted?.exp_date, true)
  const reasons = []
  const verdicts = ['LOOKS_OK']
  const confidence = Number(extracted?.confidence ?? 0)
  const lowConfidence = confidence < 0.4
  const bothDatesMissing = !mfg && !exp
  const unreadable = lowConfidence || bothDatesMissing

  if (lowConfidence) {
    reasons.push(REASONS.lowConfidence(confidence))
    verdicts.push('UNREADABLE')
  }
  if (bothDatesMissing) {
    reasons.push(REASONS.bothDates)
    verdicts.push('UNREADABLE')
  }
  if (exp && exp < today) {
    reasons.push(REASONS.expired(isoDate(exp)))
    verdicts.push('EXPIRED')
  }
  if (mfg && exp) {
    if (exp < mfg) {
      reasons.push(REASONS.expiryBeforeMfg(isoDate(exp), isoDate(mfg)))
      verdicts.push('SUSPICIOUS')
    } else {
      const [min, max] = SHELF_LIFE[extracted?.category] || [1, 60]
      const months = shelfLifeMonths(mfg, exp)
      if (months < min || months > max) {
        reasons.push(REASONS.shelf(months, extracted?.category || 'other', min, max))
        verdicts.push('SUSPICIOUS')
      }
    }
  }
  if (mfg && mfg > today) {
    reasons.push('Manufacture date is in the future.')
    verdicts.push('SUSPICIOUS')
  }
  if (!mfg && exp) {
    reasons.push('Manufacture date is missing.')
    verdicts.push('SUSPICIOUS')
  }
  const batchMissing = !extracted?.batch_no || !String(extracted.batch_no).trim()
  if (batchMissing && !unreadable) {
    reasons.push(REASONS.noBatch)
    verdicts.push('SUSPICIOUS')
  }
  if (!extracted?.bsti_mark_seen) {
    reasons.push(REASONS.noBsti)
  }
  if (!exp && !unreadable) {
    verdicts.push('SUSPICIOUS')
    reasons.push(REASONS.noExpiry)
  }

  const priority = { LOOKS_OK: 1, UNREADABLE: 2, SUSPICIOUS: 3, EXPIRED: 4 }
  const verdict = verdicts.reduce((best, current) => (priority[current] > priority[best] ? current : best), 'LOOKS_OK')
  if (verdict === 'LOOKS_OK' && reasons.length === 0) reasons.push(REASONS.allPassed)
  return { verdict, reasons }
}

const EXPIRED_ON = monthsFromToday(-1)
const SUSPICIOUS_EXP = monthsFromToday(40)

const SCENARIOS = {
  looks_ok: {
    extracted: {
      product_name: 'Shonar Bangla Mustard Oil 1L',
      category: 'oil',
      batch_no: 'SB-2026-09',
      mfg_date: monthsFromToday(-8),
      exp_date: monthsFromToday(10),
      date_text_raw: 'MFG 04/2026  EXP 10/2027',
      bsti_mark_seen: true,
      confidence: 0.91,
    },
    verdict: 'LOOKS_OK',
    reasons: ['Sample dates and batch appear consistent.'],
    verification: { status: 'agree', fields_disagreeing: [] },
    batch_risk: getMockBatchRisk('SB-2026-09'),
    ingredients: {
      text: 'Mustard oil, vitamin E (tocopherol)',
      allergens: ['mustard'],
      caution_additives: [],
    },
  },
  suspicious: {
    extracted: {
      product_name: 'Bhalobasha Baby Cereal 300g',
      category: 'baby_food',
      batch_no: 'BB-330',
      mfg_date: monthsFromToday(-2),
      exp_date: SUSPICIOUS_EXP,
      date_text_raw: 'MFG 10/2026  EXP 06/2030',
      bsti_mark_seen: false,
      confidence: 0.63,
    },
    verdict: 'SUSPICIOUS',
    reasons: [
      "Implausible shelf life (42 months) for category 'baby_food' (expected 6-30 months).",
      'Two readings disagree, please check the highlighted fields.',
      'No BSTI mark visible; imported products may not carry one.',
    ],
    verification: { status: 'disagree', fields_disagreeing: ['exp_date'] },
    batch_risk: getMockBatchRisk('BB-330'),
    ingredients: {
      text: 'Wheat flour, milk powder, sugar, soy lecithin, artificial flavour',
      allergens: ['wheat/gluten', 'milk', 'soy'],
      caution_additives: [
        {
          name: 'Tartrazine',
          source: 'BFSA Food Additives Regulations 2017 (demo entry, unverified)',
          clause: 'Caution schedule — verify before use',
        },
      ],
    },
  },
  expired: {
    extracted: {
      product_name: 'Meghna Milk Powder 500g',
      category: 'baby_food',
      batch_no: 'MG-771',
      mfg_date: monthsFromToday(-20),
      exp_date: EXPIRED_ON,
      date_text_raw: `MFG 04/2025  EXP ${EXPIRED_ON.slice(5, 7)}/2026`,
      bsti_mark_seen: true,
      confidence: 0.87,
    },
    verdict: 'EXPIRED',
    reasons: [`Product expired on ${EXPIRED_ON}.`],
    verification: { status: 'agree', fields_disagreeing: [] },
    batch_risk: getMockBatchRisk('MG-771'),
    ingredients: {
      text: 'Milk powder, soy lecithin',
      allergens: ['milk', 'soy'],
      caution_additives: [],
    },
  },
  unreadable: {
    extracted: {
      product_name: null,
      category: null,
      batch_no: null,
      mfg_date: null,
      exp_date: null,
      date_text_raw: null,
      bsti_mark_seen: false,
      confidence: 0.23,
    },
    verdict: 'UNREADABLE',
    reasons: [
      'Low extraction confidence (0.23).',
      'Both manufacture and expiry dates are missing or unreadable.',
      'No BSTI mark visible; imported products may not carry one.',
    ],
    verification: { status: 'skipped', fields_disagreeing: [] },
    batch_risk: null,
    ingredients: { text: null, allergens: [], caution_additives: [] },
  },
}

export const DEMO_SCENARIO_KEYS = ['looks_ok', 'suspicious', 'expired', 'unreadable']

export function getDemoScenario(key) {
  return structuredClone(SCENARIOS[key] || SCENARIOS.looks_ok)
}

export function scenarioForFileCount(count) {
  if (count >= 4) return 'unreadable'
  if (count === 3) return 'expired'
  if (count === 2) return 'suspicious'
  return 'looks_ok'
}

export { LEVEL_RANK }
