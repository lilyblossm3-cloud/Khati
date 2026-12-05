export function formatDate(value, lang = 'en') {
  if (!value) return lang === 'bn' ? 'পাওয়া যায়নি' : 'Not found'
  const monthOnly = /^([0-9]{4})-([0-9]{2})$/.exec(value)
  const date = monthOnly ? new Date(Number(monthOnly[1]), Number(monthOnly[2]) - 1, 1) : new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', {
    day: monthOnly ? undefined : 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatReportDate(value, lang = 'en') {
  if (!value) return lang === 'bn' ? 'তারিখ পাওয়া যায়নি' : 'Date unavailable'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return lang === 'bn' ? 'তারিখ পাওয়া যায়নি' : 'Date unavailable'
  return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}