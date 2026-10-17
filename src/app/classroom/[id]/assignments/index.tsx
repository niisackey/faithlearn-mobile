import { useCallback, useState } from 'react'
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router'
import { FlatList, Pressable, Text, View } from 'react-native'
import { api } from '../../../../api/client'
import type { Assignment } from '../../../../api/types'
import { Button, Centered, ErrorText, Loading } from '../../../../components/ui'
import { kindEmoji, makeStyles, useTheme } from '../../../../theme'
import { dayLabel, isoDay } from '../../../../utils/dates'

/** Teacher: the class's assignments with how many learners are done. */
export default function AssignmentsScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>()
  const classroomId = Number(id)
  const styles = useStyles()
  const { colors } = useTheme()
  const [items, setItems] = useState<Assignment[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useFocusEffect(
    useCallback(() => {
      api
        .assignments(classroomId)
        .then(setItems)
        .catch((e) => setError(e instanceof Error ? e.message : 'Could not load assignments'))
    }, [classroomId]),
  )

  if (!items && error)
    return (
      <Centered>
        <ErrorText message={error} />
      </Centered>
    )
  if (!items) return <Loading />

  const today = isoDay()
  return (
    <>
      <Stack.Screen options={{ title: name ? `Assignments · ${name}` : 'Assignments' }} />
      <FlatList
        data={items}
        keyExtractor={(a) => String(a.id)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <Button
            title="Assign a lesson"
            onPress={() =>
              router.push({ pathname: '/classroom/[id]/assignments/new', params: { id: String(classroomId), name: name ?? '' } })
            }
          />
        }
        ListEmptyComponent={
          <Text style={styles.empty}>No assignments yet. Assign a lesson for your learners to do before next class.</Text>
        }
        renderItem={({ item }) => {
          const allDone = item.total > 0 && item.done_count === item.total
          const pastDue = item.due_date !== null && item.due_date < today
          return (
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                router.push({
                  pathname: '/classroom/[id]/assignments/[assignmentId]',
                  params: { id: String(classroomId), assignmentId: String(item.id) },
                })
              }
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
            >
              <Text style={styles.emoji}>{kindEmoji[item.lesson.kind]}</Text>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.title}>{item.lesson.title}</Text>
                <Text style={[styles.muted, pastDue && !allDone && { color: colors.danger }]}>
                  {item.due_date ? `${pastDue ? 'Was due' : 'Due'} ${dayLabel(item.due_date)}` : 'No due date'}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.count, allDone && { color: colors.success }]}>
                  {item.done_count}/{item.total}
                </Text>
                <Text style={styles.muted}>done</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          )
        }}
      />
    </>
  )
}

const useStyles = makeStyles((colors) => ({
  list: { padding: 16, gap: 10, paddingBottom: 48 },
  empty: { textAlign: 'center', color: colors.muted, fontSize: 16, marginTop: 24, paddingHorizontal: 24 },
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
  muted: { fontSize: 13, color: colors.muted },
  count: { fontSize: 18, fontWeight: '800', color: colors.text },
  chevron: { fontSize: 24, color: colors.muted },
}))
