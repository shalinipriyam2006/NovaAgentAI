import { useEffect, useState } from 'react';

const THEME_KEY = 'novaagent_theme_mode';

function resolveTheme(mode) {
  if (mode === 'dark' || mode === 'light') return mode;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'dark';
}

export function useTheme() {
  const [themeMode, setThemeMode] = useState(() => {
    if (typeof window === 'undefined') return 'dark';
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light' || saved === 'system') return saved;
    return 'dark';
  });

  const [resolvedTheme, setResolvedTheme] = useState(() => resolveTheme(themeMode));

  useEffect(() => {
    const apply = () => {
      const resolved = resolveTheme(themeMode);
      setResolvedTheme(resolved);
      const root = document.documentElement;
      if (resolved === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };

    apply();
    window.localStorage.setItem(THEME_KEY, themeMode);

    if (themeMode === 'system' && window.matchMedia) {
      const mql = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = () => apply();
      mql.addEventListener?.('change', handler);
      return () => mql.removeEventListener?.('change', handler);
    }
    return undefined;
  }, [themeMode]);

  const cycleTheme = () => {
    setThemeMode((prev) =>
      prev === 'dark' ? 'light' : prev === 'light' ? 'system' : 'dark'
    );
  };

  return { theme: resolvedTheme, themeMode, setThemeMode, cycleTheme };
}
