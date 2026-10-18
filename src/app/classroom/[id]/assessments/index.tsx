import { useCallback, useState } from 'react'
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router'
import { FlatList, Pressable, Text, View } from 'react-native'
import { api } from '../../../../api/client'
import type { AssessmentSummary } from '../../../../api/types'
import { Button, Centered, ErrorText, Loading } from '../../../../components/ui'
import { makeStyles, useTheme } from '../../../../theme'

/** Teacher: the class's timed tests: open ones first, then drafts, then closed. */
export default function AssessmentsScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>()
  const classroomId = Number(id)
  const styles = useStyles()
  const { colors } = useTheme()
  const [items, setItems] = useState<AssessmentSummary[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useFocusEffect(
    useCallback(() => {
      api
        .assessments(classroomId)
        .then(setItems)
        .catch((e) => setError(e instanceof Error ? e.message : 'Could not load tests'))
    }, [classroomId]),
  )

  if (!items && error)
    return (
      <Centered>
        <ErrorText message={error} />
      </Centered>
    )
  if (!items) return <Loading />

  const badge = {
    open: { label: 'LIVE', color: colors.success },
    draft: { label: 'DRAFT', color: colors.muted },
    closed: { label: 'CLOSED', color: colors.muted },
  } as const

  return (
    <>
      <Stack.Screen options={{ title: name ? `Timed tests · ${name}` : 'Timed tests' }} />
      <FlatList
        data={items}
        keyExtractor={(a) => String(a.id)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <Button
            title="New timed test"
            onPress={() =>
              router.push({ pathname: '/classroom/[id]/assessments/new', params: { id: String(classroomId), name: name ?? '' } })
            }
          />
        }
        ListEmptyComponent={
          <Text style={styles.empty}>
            No tests yet. Build one from lesson quizzes, then open it in class when everyone’s ready.
          </Text>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              router.push({
                pathname: '/classroom/[id]/assessments/[assessmentId]',
                params: { id: String(classroomId), assessmentId: String(item.id) },
              })
            }
            style={({ pressed }) => [styles.row, item.status === 'open' && { borderColor: colors.success }, pressed && { opacity: 0.7 }]}
          >
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.badge, { color: badge[item.status].color }]}>{badge[item.status].label}</Text>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.muted}>
                {item.question_count} questions · {item.time_limit_minutes} min
              </Text>
            </View>
            {item.status !== 'draft' && (
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.count}>
                  {item.submitted_count}/{item.member_count}
                </Text>
                <Text style={styles.muted}>submitted</Text>
              </View>
            )}
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        )}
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
    borderWidth: 2,
    borderColor: colors.border,
  },
  badge: { fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  title: { fontSize: 17, fontWeight: '700', color: colors.text },
  muted: { fontSize: 13, color: colors.muted },
  count: { fontSize: 18, fontWeight: '800', color: colors.text },
  chevron: { fontSize: 24, color: colors.muted },
}))
