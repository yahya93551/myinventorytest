'use client';

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from 'react';

type ThemeContextType = {
  dark: boolean;
  setDark: (value: boolean) => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const themePreferenceEvent = 'theme-preference-change';

function subscribeToTheme(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(themePreferenceEvent, onChange);

  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(themePreferenceEvent, onChange);
  };
}

function getThemeSnapshot() {
  return localStorage.getItem('theme-preference') === 'dark';
}

function getServerThemeSnapshot() {
  return false;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const dark = useSyncExternalStore(subscribeToTheme, getThemeSnapshot, getServerThemeSnapshot);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('theme-dark', dark);
    root.classList.toggle('theme-light', !dark);
  }, [dark]);

  // Persist theme to localStorage
  const handleSetDark = (value: boolean) => {
    localStorage.setItem('theme-preference', value ? 'dark' : 'light');
    window.dispatchEvent(new Event(themePreferenceEvent));
  };

  return (
    <ThemeContext.Provider value={{ dark, setDark: handleSetDark }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
