import { useCallback, useState } from 'react'
import { Stack, useFocusEffect } from 'expo-router'
import { FlatList, Text, View } from 'react-native'
import { api } from '../api/client'
import type { MyAssessment } from '../api/types'
import { GradeRow, gradedTests, percent } from '../components/MyGrades'
import { Centered, ErrorText, Loading } from '../components/ui'
import { makeStyles } from '../theme'

/** Every timed test the learner has taken, newest first. */
export default function GradesScreen() {
  const styles = useStyles()
  const [grades, setGrades] = useState<MyAssessment[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useFocusEffect(
    useCallback(() => {
      api
        .myAssessments()
        .then((all) => setGrades(gradedTests(all)))
        .catch((e) => setError(e instanceof Error ? e.message : 'Could not load grades'))
    }, []),
  )

  if (!grades && error)
    return (
      <Centered>
        <ErrorText message={error} />
      </Centered>
    )
  if (!grades) return <Loading />

  const pcts = grades.map(percent).filter((p): p is number => p !== null)
  const average = pcts.length ? Math.round(pcts.reduce((s, p) => s + p, 0) / pcts.length) : null
  const best = pcts.length ? Math.max(...pcts) : null

  return (
    <>
      <Stack.Screen options={{ title: 'My grades' }} />
      <FlatList
        data={grades}
        keyExtractor={(a) => String(a.id)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          grades.length > 0 ? (
            <View style={styles.stats}>
              <Stat label="Tests" value={String(grades.length)} />
              <Stat label="Average" value={average !== null ? `${average}%` : '–'} />
              <Stat label="Best" value={best !== null ? `${best}%` : '–'} />
            </View>
          ) : null
        }
        ListEmptyComponent={<Text style={styles.empty}>No grades yet. Timed tests from your teacher will show here.</Text>}
        renderItem={({ item }) => <GradeRow a={item} />}
      />
    </>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  const styles = useStyles()
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  )
}

const useStyles = makeStyles((colors) => ({
  list: { padding: 16, gap: 10, paddingBottom: 48 },
  empty: { textAlign: 'center', color: colors.muted, fontSize: 16, marginTop: 32, paddingHorizontal: 24 },
  stats: { flexDirection: 'row', gap: 10, marginBottom: 6 },
  stat: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 14, borderRadius: 16, backgroundColor: colors.primarySoft },
  statValue: { fontSize: 22, fontWeight: '800', color: colors.primary },
  statLabel: { fontSize: 13, color: colors.muted },
}))
