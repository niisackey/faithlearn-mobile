import { useCallback, useEffect, useState } from 'react'
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router'
import { Alert, Platform, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'
import { api } from '../../../../api/client'
import type { AssessmentDetail } from '../../../../api/types'
import { Button, Centered, ErrorText, Loading } from '../../../../components/ui'
import { makeStyles, useTheme } from '../../../../theme'
import { duration, reasonLabel } from '../../../../utils/assessments'

function confirm(title: string, message: string, action: string): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(globalThis.confirm?.(message) ?? false)
  return new Promise((resolve) =>
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: action, style: 'destructive', onPress: () => resolve(true) },
    ]),
  )
}

/** Teacher: open/close the test and watch results come in. */
export default function AssessmentDetailScreen() {
  const { id, assessmentId } = useLocalSearchParams<{ id: string; assessmentId: string }>()
  const classroomId = Number(id)
  const aid = Number(assessmentId)
  const styles = useStyles()
  const { colors } = useTheme()
  const [detail, setDetail] = useState<AssessmentDetail | null>(null)
  const [showQuestions, setShowQuestions] = useState(false)
  const [busy, setBusy] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setDetail(await api.assessment(classroomId, aid))
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load test')
    }
  }, [classroomId, aid])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  // While the test is live, refresh results every 10 seconds.
  useEffect(() => {
    if (detail?.status !== 'open') return
    const timer = setInterval(load, 10_000)
    return () => clearInterval(timer)
  }, [detail?.status, load])

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true)
    setError(null)
    try {
      await action()
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  const openTest = async () => {
    if (await confirm('Open test', `Learners can start "${detail?.title}" now, with ${detail?.time_limit_minutes} minutes each.`, 'Open'))
      run(() => api.openAssessment(classroomId, aid))
  }
  const closeTest = async () => {
    if (await confirm('Close test', "No one else can start. Anyone still taking it is graded on what they've answered.", 'Close'))
      run(() => api.closeAssessment(classroomId, aid))
  }
  const remove = async () => {
    if (!(await confirm('Delete test', 'Delete this test and all its results?', 'Delete'))) return
    try {
      await api.deleteAssessment(classroomId, aid)
      router.back()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not delete')
    }
  }

  if (!detail && error)
    return (
      <Centered>
        <ErrorText message={error} />
      </Centered>
    )
  if (!detail) return <Loading />

  const statusText = { draft: 'Draft: learners can’t see it yet', open: 'LIVE: learners can start now', closed: 'Closed' }
  const inProgress = detail.results.filter((r) => r.status === 'in_progress').length

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true)
            await load()
            setRefreshing(false)
          }}
        />
      }
    >
      <Stack.Screen options={{ title: detail.title }} />

      <View style={[styles.summary, detail.status === 'open' && { backgroundColor: colors.success }]}>
        <Text style={[styles.status, detail.status === 'open' && { color: '#FFFFFF' }]}>{statusText[detail.status]}</Text>
        <Text style={[styles.muted, detail.status === 'open' && { color: '#FFFFFF' }]}>
          {detail.question_count} questions · {detail.time_limit_minutes} minutes each
          {detail.status !== 'draft' ? ` · ${detail.submitted_count}/${detail.member_count} submitted` : ''}
          {inProgress > 0 ? ` · ${inProgress} taking it now` : ''}
        </Text>
      </View>

      {detail.status === 'draft' && <Button title={busy ? 'Opening…' : 'Open test now'} onPress={openTest} disabled={busy} />}
      {detail.status === 'open' && <Button title={busy ? 'Closing…' : 'Close test'} onPress={closeTest} disabled={busy} />}
      <ErrorText message={error} />

      {detail.status !== 'draft' && (
        <View style={{ gap: 8 }}>
          <Text style={styles.heading}>Results</Text>
          {detail.results.length === 0 && <Text style={styles.muted}>No learners in this class.</Text>}
          {detail.results.map((r, i) => {
            const flagged = r.submit_reason === 'left_app' || r.submit_reason === 'not_submitted'
            return (
              <View key={r.user_id} style={[styles.row, flagged && { borderColor: colors.danger }]}>
                <Text style={styles.rank}>{r.status === 'submitted' ? i + 1 : '·'}</Text>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.name}>{r.display_name}</Text>
                  <Text style={[styles.muted, flagged && { color: colors.danger }]}>
                    {r.status === 'not_started'
                      ? 'Not started'
                      : r.status === 'in_progress'
                        ? 'Taking it now…'
                        : `${r.submit_reason ? reasonLabel[r.submit_reason] : 'Submitted'}${r.seconds_taken !== null ? ` · ${duration(r.seconds_taken)}` : ''}`}
                  </Text>
                </View>
                {r.score !== null && (
                  <Text style={[styles.score, r.score === r.max_score && { color: colors.success }]}>
                    {r.score}/{r.max_score}
                  </Text>
                )}
              </View>
            )
          })}
        </View>
      )}

      <Pressable accessibilityRole="button" onPress={() => setShowQuestions((s) => !s)} hitSlop={8}>
        <Text style={styles.link}>{showQuestions ? 'Hide questions' : `Show the ${detail.question_count} questions`}</Text>
      </Pressable>
      {showQuestions &&
        detail.questions.map((q, i) => (
          <View key={q.id} style={styles.question}>
            <Text style={styles.name}>
              {i + 1}. {q.prompt}
            </Text>
            {q.choices.map((c) => (
              <Text key={c.id} style={[styles.muted, c.is_correct && { color: colors.success, fontWeight: '700' }]}>
                {c.is_correct ? '✓ ' : '   '}
                {c.text}
              </Text>
            ))}
          </View>
        ))}

      <Button title="Delete test" variant="secondary" onPress={remove} />
    </ScrollView>
  )
}

const useStyles = makeStyles((colors) => ({
  container: { padding: 16, gap: 12, paddingBottom: 48 },
  summary: { gap: 4, padding: 16, borderRadius: 20, backgroundColor: colors.primarySoft },
  status: { fontSize: 18, fontWeight: '800', color: colors.text },
  heading: { fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 4 },
  muted: { fontSize: 14, color: colors.muted },
  link: { fontSize: 15, fontWeight: '700', color: colors.primary },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rank: { width: 24, fontSize: 16, fontWeight: '800', textAlign: 'center', color: colors.text },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  score: { fontSize: 17, fontWeight: '800', color: colors.text },
  question: { gap: 4, padding: 12, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
}))
