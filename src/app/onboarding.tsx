import { useState } from 'react'
import { router } from 'expo-router'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AgeGroupPicker } from '../components/AgeGroupPicker'
import { Button, ErrorText, Field } from '../components/ui'
import { useSession } from '../state/session'
import { makeStyles, useTheme } from '../theme'

function RoleCard({ emoji, title, subtitle, onPress }: { emoji: string; title: string; subtitle: string; onPress: () => void }) {
  const { colors } = useTheme()
  const styles = useStyles()
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.roleCard, pressed && { transform: [{ scale: 0.98 }], borderColor: colors.primary }]}
    >
      <Text style={styles.roleEmoji}>{emoji}</Text>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={styles.roleTitle}>{title}</Text>
        <Text style={styles.roleSubtitle}>{subtitle}</Text>
      </View>
    </Pressable>
  )
}

export default function Onboarding() {
  const { startAsGuest } = useSession()
  const styles = useStyles()
  const [step, setStep] = useState<'role' | 'age'>('role')
  const [ageGroupId, setAgeGroupId] = useState<number | null>(null)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const start = async () => {
    if (ageGroupId === null) return
    setBusy(true)
    setError(null)
    try {
      await startAsGuest(ageGroupId, name.trim() || undefined)
      router.replace('/(tabs)')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start')
    } finally {
      setBusy(false)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.hello}>👋 Welcome to faithlearn</Text>

          {step === 'role' ? (
            <>
              <Text style={styles.question}>Who’s using faithlearn?</Text>
              <RoleCard
                emoji="🧒"
                title="I'm a learner"
                subtitle="Bible stories, songs and quizzes for every age. No account needed to start."
                onPress={() => setStep('age')}
              />
              <RoleCard
                emoji="🧑‍🏫"
                title="I'm a teacher"
                subtitle="Create classes, share a join code and follow your learners."
                onPress={() => router.push({ pathname: '/auth/register', params: { role: 'teacher' } })}
              />
              <Button title="I already have an account" variant="secondary" onPress={() => router.push('/auth/login')} />
            </>
          ) : (
            <>
              <Text style={styles.question}>Which age group are you in?</Text>
              <Text style={styles.sub}>We’ll show lessons made for your group.</Text>
              <AgeGroupPicker value={ageGroupId} onChange={setAgeGroupId} />

              <Field label="What should we call you? (optional)" value={name} onChangeText={setName} maxLength={40} />

              <ErrorText message={error} />
              <Button title={busy ? 'Getting ready…' : "Let's go!"} onPress={start} disabled={ageGroupId === null || busy} />
              <Button title="Back" variant="secondary" onPress={() => setStep('role')} />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const useStyles = makeStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 24, gap: 20 },
  hello: { fontSize: 30, fontWeight: '800', color: colors.text, marginTop: 24 },
  sub: { fontSize: 17, color: colors.muted },
  question: { fontSize: 20, fontWeight: '700', color: colors.text, marginTop: 8 },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 20,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
  },
  roleEmoji: { fontSize: 40 },
  roleTitle: { fontSize: 20, fontWeight: '800', color: colors.text },
  roleSubtitle: { fontSize: 15, color: colors.muted },
}))
