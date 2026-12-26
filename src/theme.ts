import { createContext, createElement, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Appearance, StyleSheet, useColorScheme } from 'react-native'
import * as SystemUI from 'expo-system-ui'
import { storage } from './state/storage'

export const lightColors = {
  bg: '#FFF9F0',
  surface: '#FFFFFF',
  text: '#2B2B3A',
  muted: '#76768A',
  primary: '#5B5BD6',
  primaryText: '#FFFFFF',
  primarySoft: '#ECECFB',
  border: '#EDE6DA',
  success: '#2F9E44',
  danger: '#E03131',
  verseBg: '#FFF3BF',
  verseLabel: '#946200',
  shadow: '#1E1B4B',
  glass: 'rgba(255, 255, 255, 0.72)',
  glassBorder: 'rgba(255, 255, 255, 0.9)',
  glassLens: 'rgba(91, 91, 214, 0.13)',
  kind: {
    story: '#F59F00',
    video: '#1C7ED6',
    song: '#D6336C',
  },
}

export type Colors = typeof lightColors

export const darkColors: Colors = {
  bg: '#121220',
  surface: '#1C1C2E',
  text: '#ECECF4',
  muted: '#9C9CB4',
  primary: '#7676EC',
  primaryText: '#FFFFFF',
  primarySoft: '#2A2A52',
  border: '#2E2E44',
  success: '#51CF66',
  danger: '#FF6B6B',
  verseBg: '#2C2614',
  verseLabel: '#F2C94C',
  shadow: '#000000',
  glass: 'rgba(30, 30, 48, 0.72)',
  glassBorder: 'rgba(255, 255, 255, 0.12)',
  glassLens: 'rgba(255, 255, 255, 0.12)',
  kind: {
    story: '#E8930C',
    video: '#2B83D6',
    song: '#D9487A',
  },
}

export const kindLabel = { story: 'Story', video: 'Video', song: 'Song' } as const
export const kindEmoji = { story: '📖', video: '🎬', song: '🎵' } as const

export type ThemePreference = 'system' | 'light' | 'dark'

interface Theme {
  colors: Colors
  dark: boolean
  preference: ThemePreference
  setPreference: (p: ThemePreference) => void
}

const THEME_KEY = 'faithlearn.theme'
const ThemeContext = createContext<Theme | null>(null)

/** Follows the phone's light/dark setting unless the user picks one under Me → Appearance. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme()
  const [preference, setPreferenceState] = useState<ThemePreference>('system')

  useEffect(() => {
    storage.get(THEME_KEY).then((v) => {
      if (v === 'light' || v === 'dark') setPreferenceState(v)
    })
  }, [])

  const dark = preference === 'system' ? system === 'dark' : preference === 'dark'
  const colors = dark ? darkColors : lightColors

  useEffect(() => {
    // Keeps native UI (alerts, keyboard) in step with an in-app override. Not available on web.
    if (typeof Appearance.setColorScheme === 'function') {
      Appearance.setColorScheme(preference === 'system' ? 'unspecified' : preference)
    }
  }, [preference])

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.bg)
  }, [colors])

  const value = useMemo<Theme>(
    () => ({
      colors,
      dark,
      preference,
      setPreference: (p) => {
        setPreferenceState(p)
        storage.set(THEME_KEY, p)
      },
    }),
    [colors, dark, preference],
  )

  return createElement(ThemeContext.Provider, { value }, children)
}

export function useTheme() {
  const theme = useContext(ThemeContext)
  if (!theme) throw new Error('useTheme must be used inside ThemeProvider')
  return theme
}

/** Defines styles from the palette; the returned hook gives the styles for the active theme. */
export function makeStyles<T extends StyleSheet.NamedStyles<T>>(factory: (c: Colors) => T) {
  const cache = new Map<Colors, T>()
  return () => {
    const { colors } = useTheme()
    let styles = cache.get(colors)
    if (!styles) {
      styles = StyleSheet.create(factory(colors))
      cache.set(colors, styles)
    }
    return styles
  }
}
