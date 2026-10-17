import { router } from 'expo-router'
import { Alert, Platform } from 'react-native'
import { useSession } from '../state/session'
import { Button } from './ui'

function confirmStartOver(isGuest: boolean): Promise<boolean> {
  const message = isGuest
    ? "This forgets this device's guest profile, including its quiz stars, and goes back to the first screen."
    : 'This logs you out and forgets this device, then goes back to the first screen. Your account and progress stay saved.'
  if (Platform.OS === 'web') return Promise.resolve(globalThis.confirm?.(message) ?? false)
  return new Promise((resolve) =>
    Alert.alert('Start over?', message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Start over', style: 'destructive', onPress: () => resolve(true) },
    ]),
  )
}

/** Back to "Who's using faithlearn?". Handy on shared phones (a teacher using a child's device) and for testing. */
export function StartOverButton() {
  const { user, startOver } = useSession()
  return (
    <Button
      title="Start over"
      variant="secondary"
      onPress={async () => {
        if (!(await confirmStartOver(!user))) return
        await startOver()
        router.replace('/onboarding')
      }}
    />
  )
}
