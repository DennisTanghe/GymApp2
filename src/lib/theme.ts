import { useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'

/** localStorage key for the chosen theme (survives refreshes). */
export const THEME_STORAGE_KEY = 'gymapp-theme'

const DEFAULT_THEME: Theme = 'light'

function readStoredTheme(): Theme {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    return stored === 'dark' || stored === 'light' ? stored : DEFAULT_THEME
  } catch {
    // Private browsing or storage disabled: fall back to the default.
    return DEFAULT_THEME
  }
}

let currentTheme: Theme = readStoredTheme()
const listeners = new Set<() => void>()

function applyTheme(): void {
  document.documentElement.dataset.theme = currentTheme
}

applyTheme()

function subscribe(onStoreChange: () => void): () => void {
  listeners.add(onStoreChange)
  return () => listeners.delete(onStoreChange)
}

function getSnapshot(): Theme {
  return currentTheme
}

export function setTheme(theme: Theme): void {
  if (theme === currentTheme) return
  currentTheme = theme
  applyTheme()
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Storage unavailable: theme still applies for this session.
  }
  listeners.forEach((listener) => listener())
}

export function toggleTheme(): void {
  setTheme(currentTheme === 'dark' ? 'light' : 'dark')
}

/** Subscribes to the app theme; switching is persisted in localStorage. */
export default function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot)
  return { theme, setTheme, toggleTheme }
}
