import { useCallback, useState } from 'react'
import { router, useFocusEffect } from 'expo-router'
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { api } from '../../api/client'
import type { LeaderboardEntry, Lesson, LessonKind, LessonSummary } from '../../api/types'
import { AssignedToYou } from '../../components/AssignedToYou'
import { LiveTests } from '../../components/LiveTests'
import { useTabBarInset } from '../../components/TabBar'
import { Button, ErrorText, Loading } from '../../components/ui'
import { useSession } from '../../state/session'
import { kindEmoji, kindLabel, makeStyles, useTheme } from '../../theme'

const kinds: LessonKind[] = ['story', 'video', 'song']

function greeting() {
  const hour = new Date().getHours()
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
}

/** Same lesson all day for everyone in an age group, moving on each day. */
function lessonOfTheDay(lessons: LessonSummary[]) {
  if (lessons.length === 0) return null
  const sorted = [...lessons].sort((a, b) => a.sequence - b.sequence)
  const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / 86_400_000)
  return sorted[day % sorted.length]
}

export default function Home() {
  const { user } = useSession()
  const { colors } = useTheme()
  const styles = useStyles()
  const insets = useSafeAreaInsets()
  const bottomInset = useTabBarInset()
  const isTeacher = user?.role === 'teacher' || user?.role === 'admin'

  const [lessons, setLessons] = useState<LessonSummary[] | null>(null)
  const [today, setToday] = useState<Lesson | null>(null)
  const [me, setMe] = useState<LeaderboardEntry | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    try {
      const [ls, board] = await Promise.all([
        api.lessons(),
        user && !isTeacher ? api.globalLeaderboard() : Promise.resolve([]),
      ])
      setLessons(ls)
      setMe(board.find((e) => e.user_id === user?.id) ?? null)
      const pick = lessonOfTheDay(ls)
      setToday(pick ? await api.lesson(pick.id) : null)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load your home page')
    }
  }, [user, isTeacher])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  if (!lessons && !error) return <Loading />

  const date = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })

  return (
    <ScrollView
      contentContainerStyle={[styles.container, { paddingTop: insets.top + 16, paddingBottom: bottomInset }]}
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
      <View style={{ gap: 4 }}>
        <Text style={styles.date}>{date}</Text>
        <Text style={styles.hello}>
          {greeting()}
          {user ? `, ${user.display_name}` : ''} 👋
        </Text>
      </View>

      <ErrorText message={error} />

      <LiveTests />

      <AssignedToYou />

      {!user ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Save your stars ⭐</Text>
          <Text style={styles.muted}>Create a free account to keep your progress and join the leaderboard.</Text>
          <Button title="Create account" onPress={() => router.push('/auth/register')} />
        </View>
      ) : isTeacher ? (
        <Pressable accessibilityRole="button" onPress={() => router.navigate('/(tabs)/profile')} style={styles.hero}>
          <Text style={styles.heroBig}>🧑‍🏫 Your classes</Text>
          <Text style={styles.heroSmall}>Create a class, share its code and follow your learners →</Text>
        </Pressable>
      ) : (
        <Pressable accessibilityRole="button" onPress={() => router.navigate('/(tabs)/leaderboard')} style={styles.hero}>
          <Text style={styles.heroBig}>⭐ {me?.total_score ?? 0} stars</Text>
          <Text style={styles.heroSmall}>
            {me ? `#${me.rank} on the leaderboard →` : 'Finish a quiz to get on the leaderboard →'}
          </Text>
        </Pressable>
      )}

      {today && (
        <View style={{ gap: 12 }}>
          <Text style={styles.section}>Today’s lesson</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/lesson/${today.id}`)}
            style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: 0.98 }] }]}
          >
            <View style={styles.todayRow}>
              <View style={[styles.badge, { backgroundColor: colors.kind[today.kind] }]}>
                <Text style={styles.badgeEmoji}>{kindEmoji[today.kind]}</Text>
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.kind, { color: colors.kind[today.kind] }]}>{kindLabel[today.kind]}</Text>
                <Text style={styles.cardTitle}>{today.title}</Text>
                {today.bible_passage && <Text style={styles.muted}>{today.bible_passage}</Text>}
              </View>
            </View>
            {today.memory_verse && (
              <View style={styles.verse}>
                <Text style={styles.verseLabel}>Memory verse</Text>
                <Text style={styles.verseText} numberOfLines={4}>
                  {today.memory_verse}
                </Text>
              </View>
            )}
            <View style={styles.start}>
              <Text style={styles.startText}>{today.has_quiz ? 'Start lesson · Quiz ⭐' : 'Start lesson'}</Text>
            </View>
          </Pressable>
        </View>
      )}

      {lessons && lessons.length > 0 && (
        <View style={{ gap: 12 }}>
          <Text style={styles.section}>Explore</Text>
          <View style={styles.tiles}>
            {kinds.map((k) => {
              const count = lessons.filter((l) => l.kind === k).length
              return (
                <Pressable
                  key={k}
                  accessibilityRole="button"
                  accessibilityLabel={`${kindLabel[k]}s, ${count} lessons`}
                  onPress={() => router.navigate({ pathname: '/(tabs)/lessons', params: { kind: k } })}
                  style={({ pressed }) => [styles.tile, pressed && { transform: [{ scale: 0.96 }] }]}
                >
                  <View style={[styles.tileIcon, { backgroundColor: colors.kind[k] }]}>
                    <Text style={styles.tileEmoji}>{kindEmoji[k]}</Text>
                  </View>
                  <Text style={styles.tileLabel}>{kindLabel[k]}s</Text>
                  <Text style={styles.muted}>{count}</Text>
                </Pressable>
              )
            })}
          </View>
        </View>
      )}
    </ScrollView>
  )
}

const useStyles = makeStyles((colors) => ({
  container: { paddingHorizontal: 20, gap: 24 },
  date: { fontSize: 13, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.5 },
  hello: { fontSize: 28, fontWeight: '800', color: colors.text },
  section: { fontSize: 20, fontWeight: '800', color: colors.text },
  muted: { fontSize: 14, color: colors.muted },
  card: { gap: 14, padding: 16, borderRadius: 24, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  cardTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  hero: { gap: 6, padding: 20, borderRadius: 24, backgroundColor: colors.primary },
  heroBig: { fontSize: 26, fontWeight: '800', color: colors.primaryText },
  heroSmall: { fontSize: 15, fontWeight: '600', color: colors.primaryText, opacity: 0.85 },
  todayRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  badge: { width: 64, height: 64, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  badgeEmoji: { fontSize: 32 },
  kind: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
  verse: { backgroundColor: colors.verseBg, borderRadius: 16, padding: 14, gap: 4 },
  verseLabel: { fontSize: 12, fontWeight: '800', color: colors.verseLabel, textTransform: 'uppercase' },
  verseText: { fontSize: 16, lineHeight: 23, fontStyle: 'italic', color: colors.text },
  start: { alignItems: 'center', paddingVertical: 14, borderRadius: 16, backgroundColor: colors.primarySoft },
  startText: { fontSize: 16, fontWeight: '700', color: colors.primary },
  tiles: { flexDirection: 'row', gap: 12 },
  tile: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 16,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tileIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tileEmoji: { fontSize: 24 },
  tileLabel: { fontSize: 15, fontWeight: '700', color: colors.text },
}))
