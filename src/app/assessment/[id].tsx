import { useCallback, useEffect, useRef, useState } from 'react'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { AppState, BackHandler, Pressable, ScrollView, Text, View } from 'react-native'
import { api } from '../../api/client'
import type { AssessmentSession, AssessmentSubmitted, MyAssessment } from '../../api/types'
import { Button, Centered, ErrorText, Loading } from '../../components/ui'
import { makeStyles, useTheme } from '../../theme'
import { reasonLabel } from '../../utils/assessments'

type Phase = 'intro' | 'taking' | 'done'

function clock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

/**
 * A learner's timed test. Rules (shown before starting): one attempt, answers save as you go,
 * and leaving the app (home button, switching apps, pulling down notifications) submits immediately.
 * The server enforces the deadline too, so a closed or killed app gains no extra time.
 */
export default function TakeAssessmentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const assessmentId = Number(id)
  const styles = useStyles()
  const { colors } = useTheme()

  const [phase, setPhase] = useState<Phase>('intro')
  const [info, setInfo] = useState<MyAssessment | null>(null)
  const [session, setSession] = useState<AssessmentSession | null>(null)
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [index, setIndex] = useState(0)
  const [remaining, setRemaining] = useState(0)
  const [result, setResult] = useState<AssessmentSubmitted | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const submitting = useRef(false)
  const offset = useRef(0) // server clock minus phone clock

  useEffect(() => {
    api
      .myAssessments()
      .then((all) => {
        const mine = all.find((a) => a.id === assessmentId) ?? null
        setInfo(mine)
        if (mine?.my_status === 'submitted' && mine.score !== null && mine.max_score !== null && mine.submit_reason) {
          setResult({ score: mine.score, max_score: mine.max_score, submit_reason: mine.submit_reason })
          setPhase('done')
        }
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load test'))
  }, [assessmentId])

  const submit = useCallback(
    async (reason: 'finished' | 'time_up' | 'left_app') => {
      if (submitting.current) return
      submitting.current = true
      setBusy(true)
      try {
        setResult(await api.submitAssessment(assessmentId, reason))
        setPhase('done')
      } catch (e) {
        // The server still grades saved answers once time is up, so nothing is lost.
        setError(e instanceof Error ? e.message : 'Could not submit. Your answers are saved; try again.')
        submitting.current = false
      } finally {
        setBusy(false)
      }
    },
    [assessmentId],
  )

  const start = async () => {
    setBusy(true)
    setError(null)
    try {
      const s = await api.startAssessment(assessmentId)
      offset.current = new Date(s.server_time).getTime() - Date.now()
      setSession(s)
      setAnswers(Object.fromEntries(Object.entries(s.answers).map(([q, c]) => [Number(q), c])))
      setRemaining(new Date(s.deadline).getTime() - (Date.now() + offset.current))
      setPhase('taking')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start the test')
    } finally {
      setBusy(false)
    }
  }

  // Countdown; submits when it reaches zero.
  useEffect(() => {
    if (phase !== 'taking' || !session) return
    const deadline = new Date(session.deadline).getTime()
    const timer = setInterval(() => {
      const left = deadline - (Date.now() + offset.current)
      setRemaining(left)
      if (left <= 0) submit('time_up')
    }, 250)
    return () => clearInterval(timer)
  }, [phase, session, submit])

  // Leaving the app submits immediately.
  useEffect(() => {
    if (phase !== 'taking') return
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') submit('left_app')
    })
    return () => sub.remove()
  }, [phase, submit])

  // No backing out mid-test (Android back button); the header back button is hidden too.
  useEffect(() => {
    if (phase !== 'taking') return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true)
    return () => sub.remove()
  }, [phase])

  const choose = (questionId: number, choiceId: number) => {
    setAnswers((a) => ({ ...a, [questionId]: choiceId }))
    api.saveAssessmentAnswer(assessmentId, questionId, choiceId).catch(() => {
      setError("An answer didn't save. Check your connection; keep going.")
    })
  }

  const header = <Stack.Screen options={{ title: info?.title ?? 'Timed test', gestureEnabled: phase !== 'taking', headerBackVisible: phase !== 'taking' }} />

  // --- result ---
  if (phase === 'done' && result) {
    const perfect = result.score === result.max_score
    return (
      <Centered>
        {header}
        <Text style={styles.bigEmoji}>{perfect ? '🏆' : result.submit_reason === 'left_app' ? '📵' : '✅'}</Text>
        <Text style={styles.score}>
          {result.score} / {result.max_score}
        </Text>
        <Text style={styles.reason}>{reasonLabel[result.submit_reason]}</Text>
        {result.submit_reason === 'left_app' && (
          <Text style={styles.muted}>You left the app, so your test was handed in with the answers you had.</Text>
        )}
        <Button title="See my grades" onPress={() => router.replace('/grades')} style={{ alignSelf: 'stretch', marginTop: 24 }} />
        <Button title="Done" variant="secondary" onPress={() => router.navigate('/(tabs)')} style={{ alignSelf: 'stretch', marginTop: 10 }} />
      </Centered>
    )
  }

  // --- rules / start ---
  if (phase === 'intro') {
    if (!info && !error) return <Loading />
    const resuming = info?.my_status === 'in_progress'
    return (
      <ScrollView contentContainerStyle={styles.container}>
        {header}
        <Text style={styles.title}>{info?.title ?? 'Timed test'}</Text>
        {info && (
          <Text style={styles.muted}>
            {info.classroom_name} · {info.question_count} questions · {info.time_limit_minutes} minutes
          </Text>
        )}
        <View style={styles.rules}>
          <Text style={styles.rulesTitle}>⚠️ Before you start</Text>
          <Text style={styles.rule}>⏱  You have {info?.time_limit_minutes ?? '?'} minutes. When time runs out, your test is handed in.</Text>
          <Text style={styles.rule}>📵  Don’t leave the app. Pressing home, switching apps or pulling down notifications hands your test in straight away.</Text>
          <Text style={styles.rule}>1️⃣  You get one try.</Text>
          <Text style={styles.rule}>💾  Each answer saves as you tap it. You can change answers until you finish.</Text>
        </View>
        <ErrorText message={error} />
        {info?.status === 'open' || resuming ? (
          <Button title={busy ? 'Starting…' : resuming ? 'Continue my test' : "I'm ready, start"} onPress={start} disabled={busy} />
        ) : (
          <Text style={styles.muted}>This test isn’t open right now. Wait for your teacher.</Text>
        )}
      </ScrollView>
    )
  }

  // --- taking ---
  if (!session) return <Loading />
  const question = session.questions[index]
  const answered = Object.keys(answers).length
  const last = index === session.questions.length - 1
  const low = remaining < 60_000

  return (
    <View style={{ flex: 1 }}>
      {header}
      <View style={[styles.timerBar, low && { backgroundColor: colors.danger }]}>
        <Text style={styles.timer}>{clock(remaining)}</Text>
        <Text style={styles.timerLabel}>
          {answered}/{session.questions.length} answered
        </Text>
      </View>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.counter}>
          Question {index + 1} of {session.questions.length}
        </Text>
        <Text style={styles.prompt}>{question.prompt}</Text>
        {question.choices.map((c) => {
          const picked = answers[question.id] === c.id
          return (
            <Pressable
              key={c.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: picked }}
              onPress={() => choose(question.id, c.id)}
              style={[styles.choice, picked && styles.choicePicked]}
            >
              <Text style={[styles.choiceText, picked && { color: colors.primaryText }]}>{c.text}</Text>
            </Pressable>
          )
        })}
        <ErrorText message={error} />
        <View style={styles.nav}>
          <Button title="Back" variant="secondary" onPress={() => setIndex(index - 1)} disabled={index === 0} style={{ flex: 1 }} />
          {last ? (
            <Button title={busy ? 'Handing in…' : 'Finish'} onPress={() => submit('finished')} disabled={busy} style={{ flex: 1 }} />
          ) : (
            <Button title="Next" onPress={() => setIndex(index + 1)} style={{ flex: 1 }} />
          )}
        </View>
        {last && answered < session.questions.length && (
          <Text style={styles.muted}>{session.questions.length - answered} question(s) still unanswered.</Text>
        )}
      </ScrollView>
    </View>
  )
}

const useStyles = makeStyles((colors) => ({
  container: { padding: 20, gap: 14, paddingBottom: 48 },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  muted: { fontSize: 15, color: colors.muted, textAlign: 'center' },
  rules: { gap: 10, padding: 18, borderRadius: 20, backgroundColor: colors.verseBg },
  rulesTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  rule: { fontSize: 16, lineHeight: 23, color: colors.text },
  timerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: colors.primary,
  },
  timer: { fontSize: 28, fontWeight: '800', color: '#FFFFFF', fontVariant: ['tabular-nums'] },
  timerLabel: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  counter: { fontSize: 15, fontWeight: '600', color: colors.muted },
  prompt: { fontSize: 23, fontWeight: '800', color: colors.text, marginBottom: 6 },
  choice: { padding: 18, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.border },
  choicePicked: { backgroundColor: colors.primary, borderColor: colors.primary },
  choiceText: { fontSize: 18, fontWeight: '600', color: colors.text },
  nav: { flexDirection: 'row', gap: 12, marginTop: 8 },
  bigEmoji: { fontSize: 72 },
  score: { fontSize: 44, fontWeight: '800', color: colors.text },
  reason: { fontSize: 18, fontWeight: '700', color: colors.muted, marginBottom: 8 },
}))
