import { useCallback, useState } from 'react'
import { router, useFocusEffect } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { api } from '../api/client'
import type { MyAssignment } from '../api/types'
import { useSession } from '../state/session'
import { kindEmoji, makeStyles, useTheme } from '../theme'
import { dayLabel } from '../utils/dates'

function dueText(a: MyAssignment) {
  if (a.done) return 'Done ✓'
  if (!a.due_date) return 'No due date'
  return a.overdue ? `Overdue · was due ${dayLabel(a.due_date)}` : `Due ${dayLabel(a.due_date)}`
}

/** Learner's assignments from their classes, to-do first. Renders nothing when there are none. */
export function AssignedToYou() {
  const { user } = useSession()
  const { colors } = useTheme()
  const styles = useStyles()
  const [items, setItems] = useState<MyAssignment[]>([])
  const [showDone, setShowDone] = useState(false)
  const isLearner = user?.role === 'learner'

  useFocusEffect(
    useCallback(() => {
      if (!isLearner) return
      api.myAssignments().then(setItems).catch(() => {})
    }, [isLearner]),
  )

  if (!isLearner || items.length === 0) return null
  const todo = items.filter((a) => !a.done)
  const done = items.filter((a) => a.done)
  const shown = showDone ? items : todo

  return (
    <View style={{ gap: 10 }}>
      <View style={styles.header}>
        <Text style={styles.section}>Assigned to you</Text>
        {done.length > 0 && (
          <Pressable accessibilityRole="button" onPress={() => setShowDone((s) => !s)} hitSlop={8}>
            <Text style={styles.link}>{showDone ? 'Hide done' : `${done.length} done`}</Text>
          </Pressable>
        )}
      </View>
      {todo.length === 0 && !showDone && <Text style={styles.muted}>All caught up! 🎉</Text>}
      {shown.map((a) => (
        <Pressable
          key={a.id}
          accessibilityRole="button"
          accessibilityLabel={`${a.lesson.title}, ${dueText(a)}`}
          onPress={() => router.push(`/lesson/${a.lesson.id}`)}
          style={({ pressed }) => [
            styles.card,
            a.overdue && { borderColor: colors.danger },
            a.done && { opacity: 0.7 },
            pressed && { transform: [{ scale: 0.98 }] },
          ]}
        >
          <View style={[styles.badge, { backgroundColor: colors.kind[a.lesson.kind] }]}>
            <Text style={styles.emoji}>{kindEmoji[a.lesson.kind]}</Text>
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.title}>{a.lesson.title}</Text>
            <Text style={[styles.muted, a.overdue && { color: colors.danger }, a.done && { color: colors.success }]}>
              {dueText(a)} · {a.classroom_name}
            </Text>
            {a.note && !a.done && <Text style={styles.note}>“{a.note}”</Text>}
          </View>
        </Pressable>
      ))}
    </View>
  )
}

const useStyles = makeStyles((colors) => ({
  header: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  section: { fontSize: 20, fontWeight: '800', color: colors.text },
  link: { fontSize: 15, fontWeight: '700', color: colors.primary },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
  },
  badge: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 24 },
  title: { fontSize: 17, fontWeight: '700', color: colors.text },
  muted: { fontSize: 14, color: colors.muted },
  note: { fontSize: 14, fontStyle: 'italic', color: colors.text },
}))
