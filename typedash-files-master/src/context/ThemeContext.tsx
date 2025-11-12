
"use client";

import type { ReactNode } from 'react';
import { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'light' | 'dark' | 'system';

interface ThemeProviderProps {
  children: ReactNode;
  defaultTheme?: Theme;
  storageKey?: string;
}

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  effectiveTheme: 'light' | 'dark'; // Actual theme being applied (light/dark)
}

const initialState: ThemeContextType = {
  theme: 'system',
  setTheme: () => null,
  effectiveTheme: 'light', // Default to light for SSR, client will correct
};

const ThemeContext = createContext<ThemeContextType>(initialState);

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

export function ThemeProvider({
  children,
  defaultTheme = 'system',
  storageKey = 'typedash-theme',
}: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof window === 'undefined') {
      return defaultTheme;
    }
    try {
      const storedTheme = localStorage.getItem(storageKey) as Theme | null;
      if (storedTheme && ['light', 'dark', 'system'].includes(storedTheme)) {
        return storedTheme;
      }
    } catch (e) {
      console.error('Failed to read theme from localStorage', e);
    }
    return defaultTheme;
  });

  const [effectiveTheme, setEffectiveTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    // This effect runs on the client after hydration
    const root = window.document.documentElement;
    
    const applyActualTheme = (currentThemeSetting: Theme) => {
      let finalTheme: 'light' | 'dark';
      if (currentThemeSetting === 'system') {
        finalTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      } else {
        finalTheme = currentThemeSetting;
      }
      
      root.classList.remove('light', 'dark');
      root.classList.add(finalTheme);
      setEffectiveTheme(finalTheme);
    };

    applyActualTheme(theme); // Apply on mount and when theme state changes

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemThemeChange = () => {
      if (theme === 'system') { // Only re-apply if current setting is 'system'
        applyActualTheme('system');
      }
    };

    mediaQuery.addEventListener('change', handleSystemThemeChange);
    return () => mediaQuery.removeEventListener('change', handleSystemThemeChange);
  }, [theme]); // Rerun when theme state changes

  const setTheme = (newTheme: Theme) => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(storageKey, newTheme);
      } catch (e) {
        console.error('Failed to save theme to localStorage', e);
      }
    }
    setThemeState(newTheme);
  };

  const contextValue = {
    theme,
    setTheme,
    effectiveTheme,
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
}
