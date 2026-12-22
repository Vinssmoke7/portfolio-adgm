import { reactive, computed } from 'vue'
import es from './es'
import en from './en'

const messages = { es, en }

const LOCALE_KEY = 'locale'
const BROWSER_LOCALE_KEY = 'browserLocale'

function detectBrowserLocale() {
  if (typeof navigator === 'undefined') return 'es'
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language]
  const match = langs.find((l) => {
    const code = l?.toLowerCase()
    return code?.startsWith('en') || code?.startsWith('es')
  })
  return match?.toLowerCase().startsWith('en') ? 'en' : 'es'
}

function getInitialLocale() {
  const browser = detectBrowserLocale()
  if (typeof localStorage === 'undefined') return browser

  const saved = localStorage.getItem(LOCALE_KEY)
  const savedBrowser = localStorage.getItem(BROWSER_LOCALE_KEY)

  if (!saved || !messages[saved] || savedBrowser !== browser) {
    localStorage.removeItem(LOCALE_KEY)
    localStorage.removeItem(BROWSER_LOCALE_KEY)
    return browser
  }

  return saved
}

const state = reactive({
  locale: getInitialLocale(),
})

if (typeof document !== 'undefined') {
  document.documentElement.lang = state.locale
}

function resolve(locale, path) {
  return path.split('.').reduce((acc, key) => (acc == null ? acc : acc[key]), messages[locale])
}

export const i18n = {
  install(app) {
    app.config.globalProperties.$t = (path) => resolve(state.locale, path) ?? path
    app.config.globalProperties.$locale = state
  },
}

export function useI18n() {
  const t = (path) => resolve(state.locale, path) ?? path

  const setLocale = (locale) => {
    if (!messages[locale]) return
    state.locale = locale
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LOCALE_KEY, locale)
      localStorage.setItem(BROWSER_LOCALE_KEY, detectBrowserLocale())
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale
    }
  }

  return {
    t,
    locale: computed(() => state.locale),
    setLocale,
    available: Object.keys(messages),
  }
}