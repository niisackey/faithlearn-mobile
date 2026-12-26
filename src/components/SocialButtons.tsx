import { useEffect, useState } from 'react'
import { router } from 'expo-router'
import * as AppleAuthentication from 'expo-apple-authentication'
import { Platform, Pressable, Text, View } from 'react-native'
import type { User } from '../api/types'
import {
  appleAvailable,
  getAppleToken,
  getGoogleToken,
  inExpoGo,
  setPendingSocial,
  SocialCancelled,
  type SocialProvider,
} from '../auth/social'
import { SignupRequired, useSession, type SocialSignup } from '../state/session'
import { makeStyles, useTheme } from '../theme'
import { ErrorText } from './ui'

/**
 * "Continue with Google" and "Sign in with Apple" (iPhone only, as Apple requires when Google is offered).
 *
 * mode "login": signs in existing accounts; a new person is sent to sign-up to pick learner/teacher.
 * mode "signup": `signup()` supplies the role / age group / name from the sign-up form (or a message if
 * something is missing), and the account is created straight away.
 */
export function SocialButtons({
  mode,
  signup,
  onDone,
}: {
  mode: 'login' | 'signup'
  signup?: () => SocialSignup | string
  onDone: (user: User) => void
}) {
  const { socialSignIn } = useSession()
  const { dark } = useTheme()
  const styles = useStyles()
  const [apple, setApple] = useState(false)
  const [busy, setBusy] = useState<SocialProvider | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    appleAvailable().then(setApple).catch(() => setApple(false))
  }, [])

  const go = async (provider: SocialProvider) => {
    setError(null)
    let info: SocialSignup | undefined
    if (mode === 'signup' && signup) {
      const s = signup()
      if (typeof s === 'string') return setError(s)
      info = s
    }
    setBusy(provider)
    try {
      const token = provider === 'google' ? await getGoogleToken() : await getAppleToken()
      try {
        const user = await socialSignIn(provider, token.idToken, info && { ...info, displayName: info.displayName || token.name || undefined })
        onDone(user)
      } catch (e) {
        if (e instanceof SignupRequired) {
          // New here: finish sign-up (learner or teacher, age group) without signing in again.
          setPendingSocial({ ...token, email: e.email, name: token.name ?? e.suggestedName })
          router.push({ pathname: '/auth/register', params: { social: '1' } })
          return
        }
        throw e
      }
    } catch (e) {
      if (!(e instanceof SocialCancelled)) setError(e instanceof Error ? e.message : 'Sign-in failed')
    } finally {
      setBusy(null)
    }
  }

  if (Platform.OS === 'web') return null

  return (
    <View style={styles.wrap}>
      <View style={styles.divider}>
        <View style={styles.line} />
        <Text style={styles.or}>or</Text>
        <View style={styles.line} />
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => go('google')}
        disabled={busy !== null}
        style={({ pressed }) => [styles.google, (pressed || busy !== null) && { opacity: 0.6 }]}
      >
        <Text style={styles.gMark}>G</Text>
        <Text style={styles.googleText}>{busy === 'google' ? 'Signing in…' : 'Continue with Google'}</Text>
      </Pressable>
      {apple && (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={
            mode === 'signup'
              ? AppleAuthentication.AppleAuthenticationButtonType.SIGN_UP
              : AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN
          }
          buttonStyle={
            dark
              ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
              : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
          }
          cornerRadius={16}
          style={styles.apple}
          onPress={() => go('apple')}
        />
      )}
      {!apple && Platform.OS === 'ios' && inExpoGo && (
        <Text style={styles.note}>Sign in with Apple and Google work in the full app, not in Expo Go.</Text>
      )}
      <ErrorText message={error} />
    </View>
  )
}

const useStyles = makeStyles((colors) => ({
  wrap: { gap: 12 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 4 },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  or: { fontSize: 14, color: colors.muted },
  google: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 15,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  gMark: { fontSize: 18, fontWeight: '800', color: '#4285F4' },
  googleText: { fontSize: 17, fontWeight: '700', color: colors.text },
  apple: { height: 52, width: '100%' },
  note: { fontSize: 13, color: colors.muted, textAlign: 'center' },
}))
