import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { ar, type Dict } from './ar'
import { en } from './en'

export type Lang = 'ar' | 'en'
const DICTS: Record<Lang, Partial<Dict>> = { ar, en }
const KEY = 'tahsil.lang'

function readLang(): Lang {
  /* الإنجليزي لسه مش موجود غير في صفحات قليلة، فأي حاجة بتوعد بلغة تانية
     اتشالت من الواجهة: مفيش زرار لغة، و?lang=en مبقاش بيقلب الصفحة.
     لما الترجمة تكتمل، الدالة دي هي المكان اللي يتفتح منه المفتاح. */
  return 'ar'
}

type Ctx = { lang: Lang; dir: 'rtl' | 'ltr'; t: (key: keyof Dict) => string; setLang: (l: Lang) => void; toggle: () => void }
const LangContext = createContext<Ctx | null>(null)

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readLang)
  const dir = lang === 'ar' ? 'rtl' : 'ltr'

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = dir
    try {
      localStorage.setItem(KEY, lang)
    } catch {
      /* ignore */
    }
  }, [lang, dir])

  const t = useCallback(
    (key: keyof Dict) => {
      const dict = DICTS[lang]
      return (dict[key] as string) || ar[key] || String(key)
    },
    [lang],
  )

  const setLang = useCallback((l: Lang) => setLangState(l), [])
  const value = useMemo<Ctx>(() => ({ lang, dir, t, setLang, toggle: () => setLangState((l) => (l === 'ar' ? 'en' : 'ar')) }), [lang, dir, t, setLang])

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}

export function useT() {
  const ctx = useContext(LangContext)
  if (!ctx) throw new Error('useT must be used inside LangProvider')
  return ctx
}
