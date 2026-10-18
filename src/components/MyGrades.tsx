import { useCallback, useState } from 'react'
import { router, useFocusEffect } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { api } from '../api/client'
import type { MyAssessment } from '../api/types'
import { useSession } from '../state/session'
import { makeStyles, useTheme } from '../theme'
import { reasonLabel } from '../utils/assessments'

export const percent = (a: MyAssessment) =>
  a.score !== null && a.max_score ? Math.round((100 * a.score) / a.max_score) : null

export function gradedTests(all: MyAssessment[]) {
  return all
    .filter((a) => a.my_status === 'submitted')
    .sort((a, b) => (b.submitted_at ?? '').localeCompare(a.submitted_at ?? ''))
}

/** One graded test: title, class and date, how it ended, score and percentage. */
export function GradeRow({ a }: { a: MyAssessment }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const pct = percent(a)
  const good = pct !== null && pct >= 80
  const flagged = a.submit_reason === 'left_app' || a.submit_reason === 'not_submitted'
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.title}>{a.title}</Text>
        <Text style={styles.muted}>
          {a.classroom_name}
          {a.submitted_at ? ` · ${new Date(a.submitted_at).toLocaleDateString()}` : ''}
        </Text>
        {a.submit_reason && a.submit_reason !== 'finished' && (
          <Text style={[styles.muted, flagged && { color: colors.danger }]}>{reasonLabel[a.submit_reason]}</Text>
        )}
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={[styles.score, good && { color: colors.success }]}>
          {a.score}/{a.max_score}
        </Text>
        {pct !== null && <Text style={styles.muted}>{pct}%</Text>}
      </View>
    </View>
  )
}

/** "My grades" card on the Me tab for learners: average plus the latest results. */
export function MyGrades() {
  const { user } = useSession()
  const styles = useStyles()
  const [grades, setGrades] = useState<MyAssessment[] | null>(null)
  const isLearner = user?.role === 'learner'

  useFocusEffect(
    useCallback(() => {
      if (!isLearner) return
      api
        .myAssessments()
        .then((all) => setGrades(gradedTests(all)))
        .catch(() => setGrades([]))
    }, [isLearner]),
  )

  if (!isLearner || grades === null) return null
  const pcts = grades.map(percent).filter((p): p is number => p !== null)
  const average = pcts.length ? Math.round(pcts.reduce((s, p) => s + p, 0) / pcts.length) : null

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.cardTitle}>My grades</Text>
        {average !== null && <Text style={styles.average}>{average}% average</Text>}
      </View>
      {grades.length === 0 ? (
        <Text style={styles.muted}>Your timed test results will show here.</Text>
      ) : (
        <>
          {grades.slice(0, 3).map((a) => (
            <GradeRow key={a.id} a={a} />
          ))}
          {grades.length > 3 && (
            <Pressable accessibilityRole="button" onPress={() => router.push('/grades')} hitSlop={8}>
              <Text style={styles.link}>See all {grades.length} grades ›</Text>
            </Pressable>
          )}
        </>
      )}
    </View>
  )
}

const useStyles = makeStyles((colors) => ({
  card: { gap: 12, padding: 16, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  header: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  cardTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  average: { fontSize: 15, fontWeight: '800', color: colors.primary },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.bg,
  },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  muted: { fontSize: 13, color: colors.muted },
  score: { fontSize: 18, fontWeight: '800', color: colors.text },
  link: { fontSize: 15, fontWeight: '700', color: colors.primary },
}))
