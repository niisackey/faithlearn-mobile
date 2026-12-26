// Extends app.json with settings that come from the environment (EAS build secrets or a local .env).
//
// Sign in with Google needs the iOS URL scheme (the "reversed" iOS client ID from Google Cloud,
// com.googleusercontent.apps.XXXX). Without it the Google plugin is left out, so builds still work,
// the Google button just explains that Google sign-in isn't set up.
module.exports = ({ config }) => {
  const plugins = [...(config.plugins ?? []), 'expo-apple-authentication']
  const iosUrlScheme = process.env.GOOGLE_IOS_URL_SCHEME
  if (iosUrlScheme) plugins.push(['@react-native-google-signin/google-signin', { iosUrlScheme }])

  return {
    ...config,
    plugins,
    ios: { ...config.ios, usesAppleSignIn: true },
  }
}
