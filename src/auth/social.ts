/**
 * Get an ID token from Google or Apple. The backend verifies it and signs the user in (see /auth/social).
 *
 * Native Google sign-in isn't available in Expo Go, only in a development or store build, so the
 * library is loaded lazily and a friendly error is thrown instead of crashing.
 */
import Constants from 'expo-constants'
import { Platform } from 'react-native'

export type SocialProvider = 'google' | 'apple'

export interface SocialToken {
  provider: SocialProvider
  idToken: string
  name: string | null
}

export class SocialCancelled extends Error {
  constructor() {
    super('Cancelled')
  }
}

/** True inside the Expo Go app, which lacks the native Google and Apple sign-in modules. */
export const inExpoGo = Constants.executionEnvironment === 'storeClient'

export async function getGoogleToken(): Promise<SocialToken> {
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID
  if (inExpoGo) throw new Error('Google sign-in works in the full app, not in Expo Go. Use email for now.')
  if (!webClientId) throw new Error("Google sign-in isn't set up in this build yet.")

  // Loaded here so Expo Go (which lacks the native module) never imports it.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { GoogleSignin, isSuccessResponse, isErrorWithCode, statusCodes } = require('@react-native-google-signin/google-signin') as typeof import('@react-native-google-signin/google-signin')
  GoogleSignin.configure({ webClientId, iosClientId })
  try {
    if (Platform.OS === 'android') await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true })
    const response = await GoogleSignin.signIn()
    if (!isSuccessResponse(response)) throw new SocialCancelled()
    const { idToken, user } = response.data
    if (!idToken) throw new Error('Google didn’t return a sign-in token. Please try again.')
    return { provider: 'google', idToken, name: user.name }
  } catch (e) {
    if (e instanceof SocialCancelled) throw e
    if (isErrorWithCode(e)) {
      if (e.code === statusCodes.SIGN_IN_CANCELLED) throw new SocialCancelled()
      if (e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) throw new Error('Google Play services is needed for Google sign-in.')
      if (e.code === statusCodes.IN_PROGRESS) throw new Error('Google sign-in is already in progress.')
    }
    throw e instanceof Error ? e : new Error('Google sign-in failed')
  }
}

export async function appleAvailable(): Promise<boolean> {
  if (Platform.OS !== 'ios') return false
  const AppleAuthentication = await import('expo-apple-authentication')
  return AppleAuthentication.isAvailableAsync()
}

export async function getAppleToken(): Promise<SocialToken> {
  const AppleAuthentication = await import('expo-apple-authentication')
  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    })
    if (!credential.identityToken) throw new Error('Apple didn’t return a sign-in token. Please try again.')
    // Apple only shares the name the very first time someone signs in to the app.
    const name = [credential.fullName?.givenName, credential.fullName?.familyName].filter(Boolean).join(' ') || null
    return { provider: 'apple', idToken: credential.identityToken, name }
  } catch (e) {
    if (e && typeof e === 'object' && 'code' in e && e.code === 'ERR_REQUEST_CANCELED') throw new SocialCancelled()
    throw e instanceof Error ? e : new Error('Apple sign-in failed')
  }
}

/** A Google/Apple sign-in from the login screen that still needs sign-up details (role, age group). */
export interface PendingSocial extends SocialToken {
  email: string | null
}

let pending: PendingSocial | null = null
export const setPendingSocial = (p: PendingSocial | null) => {
  pending = p
}
export const takePendingSocial = () => {
  const p = pending
  pending = null
  return p
}
