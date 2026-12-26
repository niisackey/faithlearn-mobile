import { useState } from 'react'
import { takePendingSocial } from '../../auth/social'
import { SocialButtons } from '../../components/SocialButtons'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { AgeGroupPicker } from '../../components/AgeGroupPicker'
import { Button, ErrorText, Field } from '../../components/ui'
import { useSession } from '../../state/session'
import { makeStyles } from '../../theme'

export default function Register() {
  const { role } = useLocalSearchParams<{ role?: string }>()
  // Arriving from "Continue with Google/Apple" on the login screen: finish sign-up with that account.
  const [pending] = useState(takePendingSocial)
  const [chosenRole, setChosenRole] = useState<'learner' | 'teacher'>(role === 'teacher' ? 'teacher' : 'learner')
  const isTeacher = role === 'teacher' || (pending !== null && chosenRole === 'teacher')
  const styles = useStyles()
  const { register, socialSignIn, guestId } = useSession()
  const [displayName, setDisplayName] = useState(pending?.name ?? '')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [ageGroupId, setAgeGroupId] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Guests already picked their age group during onboarding; teachers see every age group.
  const needsGroup = !guestId && !isTeacher
  const valid = pending
    ? displayName.trim() && (!needsGroup || ageGroupId !== null)
    : displayName.trim() && email.trim() && password.length >= 8 && (!needsGroup || ageGroupId !== null)

  // Sign-up details for Google/Apple (from this form), or a message saying what's missing.
  const socialSignup = () => {
    if (needsGroup && ageGroupId === null) return 'Pick your age group first.'
    return {
      role: isTeacher ? ('teacher' as const) : ('learner' as const),
      ageGroupId: needsGroup && ageGroupId !== null ? ageGroupId : undefined,
      displayName: displayName.trim() || undefined,
    }
  }
  const finish = (teacher: boolean) => router.replace(teacher ? '/(tabs)/profile' : '/(tabs)')

  const submit = async () => {
    setBusy(true)
    setError(null)
    try {
      if (pending) {
        const info = socialSignup()
        if (typeof info === 'string') throw new Error(info)
        const user = await socialSignIn(pending.provider, pending.idToken, info)
        return finish(user.role === 'teacher')
      }
      await register({
        email: email.trim(),
        password,
        displayName: displayName.trim(),
        ageGroupId: needsGroup && ageGroupId !== null ? ageGroupId : undefined,
        role: isTeacher ? 'teacher' : 'learner',
      })
      router.replace(isTeacher ? '/(tabs)/profile' : '/(tabs)')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create account')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: pending ? 'Finish signing up' : isTeacher ? 'Teacher sign-up' : 'Create account' }} />
      {pending && (
        <>
          <Text style={styles.note}>
            Signing up with {pending.provider === 'google' ? 'Google' : 'Apple'}
            {pending.email ? ` as ${pending.email}` : ''}. A few details and you’re in.
          </Text>
          {role !== 'teacher' && (
            <View style={styles.roles}>
              {(['learner', 'teacher'] as const).map((r) => (
                <Pressable
                  key={r}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: chosenRole === r }}
                  onPress={() => setChosenRole(r)}
                  style={[styles.role, chosenRole === r && styles.roleOn]}
                >
                  <Text style={[styles.roleText, chosenRole === r && styles.roleTextOn]}>
                    {r === 'learner' ? '🧒 I’m a learner' : '🧑‍🏫 I’m a teacher'}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </>
      )}
      {pending ? null : isTeacher ? (
        <Text style={styles.note}>
          Create your teacher account to set up classes. Your learners join with a code you share.
        </Text>
      ) : (
        guestId && <Text style={styles.note}>Your quiz stars so far will move to your new account.</Text>
      )}
      <Field
        label={isTeacher ? 'Your name (learners will see it)' : 'Name to show on the leaderboard'}
        value={displayName}
        onChangeText={setDisplayName}
        maxLength={40}
        placeholder={isTeacher ? 'e.g. Auntie Anna' : undefined}
      />
      {!pending && (
        <>
          <Field
            label={isTeacher ? 'Email' : "Email (children can use a parent's)"}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />
          <Field label="Password (at least 8 characters)" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
        </>
      )}
      {needsGroup && (
        <>
          <Text style={styles.label}>Age group</Text>
          <AgeGroupPicker value={ageGroupId} onChange={setAgeGroupId} />
        </>
      )}
      <ErrorText message={error} />
      <Button title={busy ? 'Creating…' : isTeacher ? 'Create teacher account' : 'Create account'} onPress={submit} disabled={!valid || busy} />
      {!pending && (
        <>
          <Button title="I already have an account" variant="secondary" onPress={() => router.replace('/auth/login')} />
          <SocialButtons mode="signup" signup={socialSignup} onDone={(user) => finish(user.role === 'teacher')} />
        </>
      )}
    </ScrollView>
  )
}

const useStyles = makeStyles((colors) => ({
  container: { padding: 24, gap: 16 },
  note: { fontSize: 15, color: colors.muted },
  label: { fontSize: 15, fontWeight: '600', color: colors.text },
  roles: { flexDirection: 'row', gap: 10 },
  role: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
  },
  roleOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  roleText: { fontSize: 15, fontWeight: '700', color: colors.text },
  roleTextOn: { color: colors.primaryText },
}))
