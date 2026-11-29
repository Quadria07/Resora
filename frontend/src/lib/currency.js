export const SUPPORTED_CURRENCIES = [
  { code: 'NGN', label: 'Nigerian Naira (NGN)' },
  { code: 'GHS', label: 'Ghanaian Cedi (GHS)' },
  { code: 'GBP', label: 'British Pound (GBP)' },
  { code: 'USD', label: 'US Dollar (USD)' },
  { code: 'KES', label: 'Kenyan Shilling (KES)' },
  { code: 'EUR', label: 'Euro (EUR)' },
  { code: 'ZAR', label: 'South African Rand (ZAR)' },
  { code: 'EGP', label: 'Egyptian Pound (EGP)' },
  { code: 'INR', label: 'Indian Rupee (INR)' },
  { code: 'BRL', label: 'Brazilian Real (BRL)' },
]

const TIMEZONE_TO_COUNTRY = {
  'Africa/Lagos': 'NG',
  'Africa/Accra': 'GH',
  'Europe/London': 'GB',
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Los_Angeles': 'US',
  'Africa/Nairobi': 'KE',
  'Africa/Johannesburg': 'ZA',
  'Africa/Cairo': 'EG',
  'Asia/Kolkata': 'IN',
  'America/Sao_Paulo': 'BR',
}

const CURRENCY_LOCALES = {
  NGN: 'en-NG',
  GHS: 'en-GH',
  GBP: 'en-GB',
  USD: 'en-US',
  KES: 'en-KE',
  EUR: 'en-IE',
  ZAR: 'en-ZA',
  EGP: 'en-EG',
  INR: 'en-IN',
  BRL: 'pt-BR',
}

export function detectBrowserCountryHint() {
  if (typeof window === 'undefined') return 'US'
  try {
    const langs = navigator.languages?.length ? navigator.languages : [navigator.language]
    for (const tag of langs) {
      if (tag && tag.includes('-')) {
        const region = tag.split('-').pop().toUpperCase()
        if (region.length === 2) return region
      }
    }
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (tz && TIMEZONE_TO_COUNTRY[tz]) return TIMEZONE_TO_COUNTRY[tz]
  } catch {
    // ignore browser API errors
  }
  return 'US'
}

export function formatCurrency(amountMajor, currencyCode = 'USD', decimals = 0) {
  const num = Number(amountMajor || 0)
  const code = (currencyCode || 'USD').toUpperCase()
  const locale = CURRENCY_LOCALES[code] || 'en-US'
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(num)
  } catch {
    return `${code} ${num.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}`
  }
}

export function convertCurrency(amountMajor, fromCurrency, toCurrency, rates) {
  const from = (fromCurrency || 'USD').toUpperCase()
  const to = (toCurrency || from).toUpperCase()
  if (from === to) return { amount: Number(amountMajor || 0), rate: 1 }
  if (!rates || !rates[from] || !rates[to]) return null
  const rate = rates[to] / rates[from]
  return {
    amount: Number(amountMajor || 0) * rate,
    rate,
  }
}

