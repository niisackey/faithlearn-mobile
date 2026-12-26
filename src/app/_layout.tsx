import { useMemo } from 'react'
import { useFonts } from 'expo-font'
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { iconFonts } from '../components/Icon'
import { SessionProvider } from '../state/session'
import { ThemeProvider, useTheme } from '../theme'

function ThemedStack() {
  const { colors, dark } = useTheme()
  const navTheme = useMemo(() => {
    const base = dark ? DarkTheme : DefaultTheme
    return {
      ...base,
      colors: { ...base.colors, primary: colors.primary, background: colors.bg, card: colors.bg, text: colors.text, border: colors.border },
    }
  }, [colors, dark])

  return (
    <NavigationThemeProvider value={navTheme}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerTintColor: colors.primary,
          headerTitleStyle: { color: colors.text },
          headerStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="lesson/[id]" options={{ title: '' }} />
        <Stack.Screen name="quiz/[id]" options={{ title: 'Quiz time!' }} />
        <Stack.Screen name="auth/login" options={{ title: 'Log in' }} />
        <Stack.Screen name="auth/register" options={{ title: 'Create account' }} />
      </Stack>
    </NavigationThemeProvider>
  )
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(iconFonts)
  if (!fontsLoaded && !fontError) return null

  return (
    <ThemeProvider>
      <SessionProvider>
        <ThemedStack />
      </SessionProvider>
    </ThemeProvider>
  )
}
