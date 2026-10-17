import { useEffect, useMemo, useState } from 'react'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { api } from '../../../../api/client'
import type { AgeGroup, LessonSummary } from '../../../../api/types'
import { Button, ErrorText, Field, Loading } from '../../../../components/ui'
import { kindEmoji, kindLabel, makeStyles, useTheme } from '../../../../theme'
import { addDays, dayLabel, isoDay, parseDay } from '../../../../utils/dates'

function nextSunday(from: string, weeksAhead = 0) {
  const d = parseDay(from)
  const daysUntil = (7 - d.getDay()) % 7 || 7 // a Sunday "next Sunday" means a week away
  return addDays(from, daysUntil + 7 * weeksAhead)
}

/** Teacher picks a lesson, an optional due date and a note. */
export default function NewAssignmentScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>()
  const styles = useStyles()
  const { colors } = useTheme()
  const today = isoDay()
  const [lessons, setLessons] = useState<LessonSummary[] | null>(null)
  const [groups, setGroups] = useState<AgeGroup[]>([])
  const [search, setSearch] = useState('')
  const [lessonId, setLessonId] = useState<number | null>(null)
  const [due, setDue] = useState<string | null>(nextSunday(today))
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([api.lessons(), api.ageGroups()])
      .then(([ls, gs]) => {
        setLessons(ls)
        setGroups(gs)
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load lessons'))
  }, [])

  const groupNames = useMemo(() => new Map(groups.map((g) => [g.id, g.name])), [groups])
  const groupName = (gid: number) => groupNames.get(gid) ?? ''
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!lessons) return []
    if (!q) return lessons
    return lessons.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        (l.bible_passage ?? '').toLowerCase().includes(q) ||
        (groupNames.get(l.age_group_id) ?? '').toLowerCase().includes(q),
    )
  }, [lessons, search, groupNames])

  const dueOptions: { label: string; value: string | null }[] = [
    { label: `This Sunday (${dayLabel(nextSunday(today))})`, value: nextSunday(today) },
    { label: `Next Sunday (${dayLabel(nextSunday(today, 1))})`, value: nextSunday(today, 1) },
    { label: 'In 3 days', value: addDays(today, 3) },
    { label: 'No due date', value: null },
  ]

  const save = async () => {
    if (lessonId === null) return
    setBusy(true)
    setError(null)
    try {
      await api.createAssignment(Number(id), { lesson_id: lessonId, due_date: due, note: note.trim() || null })
      router.back()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not assign lesson')
      setBusy(false)
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: name ? `Assign · ${name}` : 'Assign a lesson' }} />

      <Text style={styles.heading}>1. Pick a lesson</Text>
      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder="Search by title, passage or age group"
        placeholderTextColor={colors.muted}
        style={styles.search}
      />
      {!lessons ? (
        error ? <ErrorText message={error} /> : <Loading />
      ) : (
        <View style={{ gap: 8 }}>
          {filtered.slice(0, 40).map((l) => {
            const selected = l.id === lessonId
            return (
              <Pressable
                key={l.id}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => setLessonId(l.id)}
                style={[styles.lesson, selected && styles.selected]}
              >
                <Text style={styles.emoji}>{kindEmoji[l.kind]}</Text>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.title, selected && { color: colors.primaryText }]}>{l.title}</Text>
                  <Text style={[styles.muted, selected && { color: colors.primaryText }]}>
                    {[groupName(l.age_group_id), kindLabel[l.kind], l.bible_passage].filter(Boolean).join(' · ')}
                  </Text>
                </View>
              </Pressable>
            )
          })}
          {filtered.length === 0 && <Text style={styles.muted}>No lessons match.</Text>}
        </View>
      )}

      <Text style={styles.heading}>2. Due date</Text>
      <View style={styles.chips}>
        {dueOptions.map((o) => {
          const selected = o.value === due
          return (
            <Pressable
              key={o.label}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => setDue(o.value)}
              style={[styles.chip, selected && styles.selected]}
            >
              <Text style={[styles.chipText, selected && { color: colors.primaryText }]}>{o.label}</Text>
            </Pressable>
          )
        })}
      </View>

      <Text style={styles.heading}>3. Note (optional)</Text>
      <Field label="Shown to learners" value={note} onChangeText={setNote} maxLength={300} placeholder="e.g. Read before Sunday!" />

      <ErrorText message={error} />
      <Button title={busy ? 'Assigning…' : 'Assign lesson'} onPress={save} disabled={lessonId === null || busy} />
    </ScrollView>
  )
}

const useStyles = makeStyles((colors) => ({
  container: { padding: 16, gap: 12, paddingBottom: 48 },
  heading: { fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 8 },
  search: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: colors.text,
  },
  lesson: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
  },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  emoji: { fontSize: 22 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  muted: { fontSize: 13, color: colors.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 99,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
  },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.text },
}))
