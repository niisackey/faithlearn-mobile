import { useEffect, useState } from 'react'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { Alert, FlatList, Platform, Text, View } from 'react-native'
import { api } from '../../../../api/client'
import type { LessonProgress } from '../../../../api/types'
import { Button, Centered, ErrorText, Loading } from '../../../../components/ui'
import { kindEmoji, makeStyles } from '../../../../theme'
import { timeAgo } from '../../../../utils/time'

function confirmRemove(name: string): Promise<boolean> {
  const message = `Remove ${name} from this class? They can rejoin with the code.`
  if (Platform.OS === 'web') return Promise.resolve(globalThis.confirm?.(message) ?? false)
  return new Promise((resolve) =>
    Alert.alert('Remove learner', message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Remove', style: 'destructive', onPress: () => resolve(true) },
    ]),
  )
}

/** One learner's record for their teacher: each lesson finished and their best quiz score. */
export default function LearnerProgressScreen() {
  const { id, userId, name } = useLocalSearchParams<{ id: string; userId: string; name?: string }>()
  const styles = useStyles()
  const [rows, setRows] = useState<LessonProgress[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .memberProgress(Number(id), Number(userId))
      .then(setRows)
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load progress'))
  }, [id, userId])

  const remove = async () => {
    if (!(await confirmRemove(name ?? 'this learner'))) return
    try {
      await api.removeMember(Number(id), Number(userId))
      router.back()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not remove learner')
    }
  }

  if (!rows && error)
    return (
      <Centered>
        <ErrorText message={error} />
      </Centered>
    )
  if (!rows) return <Loading />

  const finished = rows.filter((r) => r.completed_at).length
  const quizzes = rows.filter((r) => r.best_score !== null)
  const stars = quizzes.reduce((sum, r) => sum + (r.best_score ?? 0), 0)

  return (
    <>
      <Stack.Screen options={{ title: name ?? 'Learner' }} />
      <FlatList
        data={rows}
        keyExtractor={(r) => String(r.lesson_id)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.stats}>
            <Stat label="Lessons done" value={finished} />
            <Stat label="Quizzes" value={quizzes.length} />
            <Stat label="Stars" value={stars} />
          </View>
        }
        ListEmptyComponent={<Text style={styles.empty}>No lessons or quizzes yet.</Text>}
        renderItem={({ item }) => {
          const perfect = item.best_score !== null && item.best_score === item.max_score
          return (
            <View style={styles.row}>
              <Text style={styles.emoji}>{kindEmoji[item.kind]}</Text>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.muted}>
                  {item.completed_at ? `Finished ${timeAgo(item.completed_at)}` : 'Not finished'}
                  {item.attempts > 0 ? ` · ${item.attempts} ${item.attempts === 1 ? 'try' : 'tries'}` : ''}
                </Text>
              </View>
              {item.best_score !== null && (
                <Text style={[styles.score, perfect && styles.perfect]}>
                  {item.best_score}/{item.max_score}
                </Text>
              )}
            </View>
          )
        }}
        ListFooterComponent={
          <View style={{ gap: 12, marginTop: 12 }}>
            <ErrorText message={error} />
            <Button title="Remove from class" variant="secondary" onPress={remove} />
          </View>
        }
      />
    </>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  const styles = useStyles()
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </View>
  )
}

const useStyles = makeStyles((colors) => ({
  list: { padding: 16, gap: 10, paddingBottom: 48 },
  stats: { flexDirection: 'row', gap: 10, marginBottom: 6 },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: colors.primarySoft,
  },
  statValue: { fontSize: 24, fontWeight: '800', color: colors.primary },
  empty: { textAlign: 'center', color: colors.muted, fontSize: 16, marginTop: 32 },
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
  emoji: { fontSize: 24 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  muted: { fontSize: 14, color: colors.muted },
  score: { fontSize: 16, fontWeight: '800', color: colors.text },
  perfect: { color: colors.success },
}))
