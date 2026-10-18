import { useCallback, useState } from 'react'
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router'
import { FlatList, Pressable, RefreshControl, Share, Text, View } from 'react-native'
import { api } from '../../../api/client'
import type { ClassMember } from '../../../api/types'
import { Button, Centered, ErrorText, Loading } from '../../../components/ui'
import { makeStyles } from '../../../theme'
import { timeAgo } from '../../../utils/time'

const medal = (rank: number) => ['🥇', '🥈', '🥉'][rank - 1] ?? String(rank)

/** Teacher's class view: join code and every learner's progress, best students first. */
export default function ClassroomScreen() {
  const { id, name, code } = useLocalSearchParams<{ id: string; name?: string; code?: string }>()
  const classroomId = Number(id)
  const styles = useStyles()
  const [members, setMembers] = useState<ClassMember[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    try {
      setMembers(await api.classMembers(classroomId))
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load class')
    }
  }, [classroomId])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  const share = () =>
    code && Share.share({ message: `Join ${name ?? 'my class'} on faithlearn! Open the app, go to Me, and enter code ${code}` })

  if (!members && error)
    return (
      <Centered>
        <ErrorText message={error} />
      </Centered>
    )
  if (!members) return <Loading />

  return (
    <>
      <Stack.Screen options={{ title: name ?? 'Class' }} />
      <FlatList
        data={members}
        keyExtractor={(m) => String(m.user_id)}
        contentContainerStyle={styles.list}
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
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            {code && (
              <Pressable accessibilityRole="button" onPress={share} style={styles.codeCard}>
                <Text style={styles.muted}>Join code (tap to share)</Text>
                <Text style={styles.code}>{code}</Text>
              </Pressable>
            )}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {members.length > 0 && (
                <Button
                  title="Attendance"
                  style={{ flex: 1 }}
                  onPress={() =>
                    router.push({ pathname: '/classroom/[id]/attendance', params: { id: String(classroomId), name: name ?? '' } })
                  }
                />
              )}
              <Button
                title="Assignments"
                variant={members.length > 0 ? 'secondary' : 'primary'}
                style={{ flex: 1 }}
                onPress={() =>
                  router.push({ pathname: '/classroom/[id]/assignments', params: { id: String(classroomId), name: name ?? '' } })
                }
              />
            </View>
            <Button
              title="Timed tests"
              variant="secondary"
              onPress={() =>
                router.push({ pathname: '/classroom/[id]/assessments', params: { id: String(classroomId), name: name ?? '' } })
              }
            />
            <Text style={styles.heading}>
              {members.length} {members.length === 1 ? 'learner' : 'learners'} · ranked by points
            </Text>
            <ErrorText message={error} />
          </View>
        }
        ListEmptyComponent={
          <Text style={styles.empty}>No learners yet. Share the join code so they can add the class under Me.</Text>
        }
        renderItem={({ item, index }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.display_name}, ${item.points} points`}
            onPress={() =>
              router.push({
                pathname: '/classroom/[id]/learner/[userId]',
                params: { id: String(classroomId), userId: String(item.user_id), name: item.display_name },
              })
            }
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
          >
            <Text style={styles.rank}>{item.points > 0 ? medal(index + 1) : '·'}</Text>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={styles.name}>{item.display_name}</Text>
              <Text style={styles.muted}>
                {item.lessons_completed} lessons · {item.quizzes_taken} quizzes
                {item.average_percent !== null ? ` · ${item.average_percent}% avg` : ''}
              </Text>
              <Text style={styles.small}>
                Active {timeAgo(item.last_active)}
                {item.sessions_total > 0 ? ` · Attendance ${item.sessions_attended}/${item.sessions_total}` : ''}
              </Text>
            </View>
            <Text style={styles.score}>{item.points} pts</Text>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        )}
      />
    </>
  )
}

const useStyles = makeStyles((colors) => ({
  list: { padding: 16, gap: 10, paddingBottom: 48 },
  codeCard: {
    alignItems: 'center',
    gap: 4,
    padding: 16,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
  },
  code: { fontSize: 30, fontWeight: '800', letterSpacing: 6, color: colors.primary },
  heading: { fontSize: 15, fontWeight: '700', color: colors.muted, marginTop: 4 },
  empty: { textAlign: 'center', color: colors.muted, fontSize: 16, marginTop: 32, paddingHorizontal: 24 },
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
  rank: { width: 32, fontSize: 20, textAlign: 'center', fontWeight: '700', color: colors.text },
  name: { fontSize: 17, fontWeight: '700', color: colors.text },
  muted: { fontSize: 14, color: colors.muted },
  small: { fontSize: 13, color: colors.muted },
  score: { fontSize: 17, fontWeight: '800', color: colors.text },
  chevron: { fontSize: 24, color: colors.muted, marginLeft: -4 },
}))
