import { useCallback, useState } from 'react'
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router'
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native'
import { api } from '../../api/client'
import type { AgeGroup, LessonKind, LessonSummary } from '../../api/types'
import { useTabBarInset } from '../../components/TabBar'
import { Centered, ErrorText, Loading } from '../../components/ui'
import { useSession } from '../../state/session'
import { kindEmoji, kindLabel, makeStyles, useTheme } from '../../theme'

const filters: (LessonKind | 'all')[] = ['all', 'story', 'video', 'song']

export default function Lessons() {
  // Home's Explore tiles link here with ?kind=story|video|song.
  const params = useLocalSearchParams<{ kind?: string }>()
  const kind = filters.find((f) => f === params.kind) ?? 'all'
  const { user } = useSession()
  const { colors } = useTheme()
  const styles = useStyles()
  const bottomInset = useTabBarInset()
  // Teachers see every age group's lessons, so label each card with its group.
  const seesAll = user?.role === 'teacher' || user?.role === 'admin'
  const [lessons, setLessons] = useState<LessonSummary[] | null>(null)
  const [groups, setGroups] = useState<AgeGroup[]>([])
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    try {
      const [ls, gs] = await Promise.all([api.lessons(), seesAll ? api.ageGroups() : Promise.resolve([])])
      setLessons(ls)
      setGroups(gs)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load lessons')
    }
  }, [seesAll])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  if (!lessons && !error) return <Loading />
  if (!lessons)
    return (
      <Centered>
        <ErrorText message={error} />
      </Centered>
    )

  return (
    <FlatList
      data={kind === 'all' ? lessons : lessons.filter((l) => l.kind === kind)}
      keyExtractor={(l) => String(l.id)}
      contentContainerStyle={[styles.list, { paddingBottom: bottomInset }]}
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
        <View style={styles.filters}>
          {filters.map((f) => (
            <Pressable
              key={f}
              accessibilityRole="button"
              accessibilityState={{ selected: kind === f }}
              onPress={() => router.setParams({ kind: f === 'all' ? '' : f })}
              style={[styles.chip, kind === f && styles.chipActive]}
            >
              <Text style={[styles.chipText, kind === f && styles.chipTextActive]}>
                {f === 'all' ? 'All' : `${kindEmoji[f]} ${kindLabel[f]}`}
              </Text>
            </Pressable>
          ))}
        </View>
      }
      ListEmptyComponent={<Text style={styles.empty}>New lessons are on the way. Check back soon!</Text>}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(`/lesson/${item.id}`)}
          style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: 0.98 }] }]}
        >
          <View style={[styles.badge, { backgroundColor: colors.kind[item.kind] }]}>
            <Text style={styles.badgeEmoji}>{kindEmoji[item.kind]}</Text>
            {item.completed && !seesAll && (
              <View style={styles.tick} accessibilityLabel="Completed">
                <Text style={styles.tickText}>✓</Text>
              </View>
            )}
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.meta}>
              {seesAll && groups.length > 0
                ? `${groups.find((g) => g.id === item.age_group_id)?.name ?? ''} · `
                : ''}
              {kindLabel[item.kind]}
              {item.bible_passage ? ` · ${item.bible_passage}` : ''}
              {item.has_quiz
                ? item.best_score !== null && !seesAll
                  ? ` · Quiz ${item.best_score}/${item.max_score} ⭐`
                  : ' · Quiz ⭐'
                : ''}
            </Text>
          </View>
        </Pressable>
      )}
    />
  )
}

const useStyles = makeStyles((colors) => ({
  list: { padding: 16, gap: 12 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 99, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontWeight: '600', color: colors.text },
  chipTextActive: { color: colors.primaryText },
  empty: { textAlign: 'center', color: colors.muted, fontSize: 16, marginTop: 48 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badge: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  badgeEmoji: { fontSize: 28 },
  tick: {
    position: 'absolute',
    right: -6,
    bottom: -6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tickText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800', lineHeight: 15 },
  title: { fontSize: 18, fontWeight: '700', color: colors.text },
  meta: { fontSize: 14, color: colors.muted },
}))
