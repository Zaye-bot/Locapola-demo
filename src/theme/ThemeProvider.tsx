import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';

export type Theme = 'light';

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const THEME_KEY = 'locapola_theme';

export function ThemeProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.documentElement.dataset.theme = 'light';
    try {
      window.localStorage.setItem(THEME_KEY, 'light');
    } catch {
      // Theme still works for this session when storage is unavailable.
    }
  }, []);

  const value = useMemo(
    () => ({
      theme: 'light' as const,
      toggleTheme: () => {},
    }),
    []
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}
