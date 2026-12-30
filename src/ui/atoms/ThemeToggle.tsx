import useTheme from '../../lib/theme'
import { MoonIcon, SunIcon } from './icons'

/** Round toggle button that switches light/dark theme and persists the choice. */
export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const nextTheme = theme === 'dark' ? 'light' : 'dark'
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${nextTheme} theme`}
      title={`Switch to ${nextTheme} theme`}
      className="rounded-full bg-tile p-2 text-muted transition-colors hover:text-strong"
    >
      {theme === 'dark' ? <MoonIcon className="h-5 w-5" /> : <SunIcon className="h-5 w-5" />}
    </button>
  )
}
