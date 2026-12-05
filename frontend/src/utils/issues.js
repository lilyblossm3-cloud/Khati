import { translateIssueType } from '../i18n.js'

export const ISSUE_TYPES = [
  { value: 'expired', label: 'Expired', color: '#a54332' },
  { value: 'counterfeit_suspected', label: 'Suspected counterfeit', color: '#b2742c' },
  { value: 'adulterated', label: 'Adulterated / bad quality', color: '#7c5a83' },
  { value: 'no_batch_info', label: 'No batch info on label', color: '#4f7189' },
  { value: 'other', label: 'Other', color: '#7d6c58' },
]

export function issueLabel(value, lang = 'en') {
  return translateIssueType(value, lang)
}

export function issueColor(value) {
  return ISSUE_TYPES.find((issue) => issue.value === value)?.color || '#8a7458'
}