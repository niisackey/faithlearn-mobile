import { useEffect, useState } from 'react'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { Alert, FlatList, Platform, Text, View } from 'react-native'
import { api } from '../../../../api/client'
import type { AssignmentDetail } from '../../../../api/types'
import { Button, Centered, ErrorText, Loading } from '../../../../components/ui'
import { kindEmoji, makeStyles, useTheme } from '../../../../theme'
import { dayLabel } from '../../../../utils/dates'
import { timeAgo } from '../../../../utils/time'

function confirmDelete(title: string): Promise<boolean> {
  const message = `Remove the assignment "${title}"? Learners' progress on the lesson is kept.`
  if (Platform.OS === 'web') return Promise.resolve(globalThis.confirm?.(message) ?? false)
  return new Promise((resolve) =>
    Alert.alert('Remove assignment', message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Remove', style: 'destructive', onPress: () => resolve(true) },
    ]),
  )
}

/** Teacher: who's done an assignment (on time or late, with quiz score) and who still needs to. */
export default function AssignmentDetailScreen() {
  const { id, assignmentId } = useLocalSearchParams<{ id: string; assignmentId: string }>()
  const styles = useStyles()
  const { colors } = useTheme()
  const [detail, setDetail] = useState<AssignmentDetail | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .assignment(Number(id), Number(assignmentId))
      .then(setDetail)
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load assignment'))
  }, [id, assignmentId])

  const remove = async () => {
    if (!detail || !(await confirmDelete(detail.lesson.title))) return
    try {
      await api.deleteAssignment(Number(id), detail.id)
      router.back()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not remove assignment')
    }
  }

  if (!detail && error)
    return (
      <Centered>
        <ErrorText message={error} />
      </Centered>
    )
  if (!detail) return <Loading />

  const notDone = detail.learners.filter((l) => !l.done).length
  return (
    <>
      <Stack.Screen options={{ title: detail.lesson.title }} />
      <FlatList
        data={detail.learners}
        keyExtractor={(l) => String(l.user_id)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.summary}>
            <Text style={styles.big}>
              {kindEmoji[detail.lesson.kind]} {detail.done_count}/{detail.total} done
            </Text>
            <Text style={styles.muted}>
              {detail.due_date ? `Due ${dayLabel(detail.due_date)}` : 'No due date'}
              {detail.lesson.bible_passage ? ` · ${detail.lesson.bible_passage}` : ''}
            </Text>
            {detail.note && <Text style={styles.note}>“{detail.note}”</Text>}
            {notDone > 0 && <Text style={styles.muted}>{notDone} still to do, listed first.</Text>}
          </View>
        }
        ListEmptyComponent={<Text style={styles.muted}>No learners in this class yet.</Text>}
        renderItem={({ item }) => (
          <View style={[styles.row, !item.done && { borderColor: colors.border }]}>
            <Text style={[styles.mark, { color: item.done ? colors.success : colors.muted }]}>{item.done ? '✓' : '○'}</Text>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.name}>{item.display_name}</Text>
              <Text style={[styles.muted, item.late && { color: colors.danger }]}>
                {item.done ? `Done ${timeAgo(item.completed_at)}${item.late ? ' · late' : ''}` : 'Not done yet'}
              </Text>
            </View>
            {item.quiz_score !== null && (
              <Text style={[styles.score, item.quiz_score === item.quiz_max && { color: colors.success }]}>
                {item.quiz_score}/{item.quiz_max}
              </Text>
            )}
          </View>
        )}
        ListFooterComponent={
          <View style={{ gap: 10, marginTop: 12 }}>
            <ErrorText message={error} />
            <Button title="Remove assignment" variant="secondary" onPress={remove} />
          </View>
        }
      />
    </>
  )
}

const useStyles = makeStyles((colors) => ({
  list: { padding: 16, gap: 10, paddingBottom: 48 },
  summary: { gap: 4, padding: 16, borderRadius: 20, backgroundColor: colors.primarySoft, marginBottom: 6 },
  big: { fontSize: 22, fontWeight: '800', color: colors.text },
  note: { fontSize: 15, fontStyle: 'italic', color: colors.text },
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
  mark: { fontSize: 22, fontWeight: '800', width: 24, textAlign: 'center' },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  muted: { fontSize: 14, color: colors.muted },
  score: { fontSize: 16, fontWeight: '800', color: colors.text },
}))
