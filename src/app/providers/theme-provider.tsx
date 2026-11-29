import * as React from 'react'

type Theme = 'light' | 'dark' | 'system'
type ResolvedTheme = Exclude<Theme, 'system'>

interface ThemeProviderProps {
  children: React.ReactNode
  defaultTheme?: Theme
  storageKey?: string
}

interface ThemeProviderState {
  theme: Theme
  resolvedTheme: ResolvedTheme
  setTheme: (theme: Theme) => void
  forcedTheme: ResolvedTheme | null
  setForcedTheme: (theme: ResolvedTheme | null) => void
}

const ThemeProviderContext = React.createContext<ThemeProviderState | undefined>(undefined)

function resolveTheme(theme: Theme): ResolvedTheme {
  return theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : theme === 'system'
      ? 'light'
      : theme
}

export function ThemeProvider({
  children,
  defaultTheme = 'light',
  storageKey = 'eduvia-theme',
}: ThemeProviderProps) {
  const [theme, setThemeState] = React.useState<Theme>(() => {
    const storedTheme = localStorage.getItem(storageKey)
    return storedTheme === 'light' || storedTheme === 'dark' || storedTheme === 'system'
      ? storedTheme
      : defaultTheme
  })
  const [forcedTheme, setForcedTheme] = React.useState<ResolvedTheme | null>(null)
  const resolvedTheme = forcedTheme ?? resolveTheme(theme)

  React.useLayoutEffect(() => {
    const applyTheme = () => {
      const next = forcedTheme ?? resolveTheme(theme)
      document.documentElement.classList.remove('light', 'dark')
      document.documentElement.classList.add(next)
      document.documentElement.style.colorScheme = next
    }
    applyTheme()
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    query.addEventListener('change', applyTheme)
    return () => query.removeEventListener('change', applyTheme)
  }, [forcedTheme, theme])

  const value = React.useMemo<ThemeProviderState>(
    () => ({
      theme,
      resolvedTheme,
      setTheme: (nextTheme) => {
        localStorage.setItem(storageKey, nextTheme)
        setThemeState(nextTheme)
      },
      forcedTheme,
      setForcedTheme,
    }),
    [forcedTheme, resolvedTheme, storageKey, theme],
  )

  return <ThemeProviderContext.Provider value={value}>{children}</ThemeProviderContext.Provider>
}

export function useTheme() {
  const context = React.useContext(ThemeProviderContext)
  if (!context) throw new Error('useTheme must be used within ThemeProvider.')
  return context
}
