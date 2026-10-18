import { useEffect, useMemo, useState } from 'react'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { api } from '../../../../api/client'
import type { AgeGroup, LessonSummary } from '../../../../api/types'
import { Button, ErrorText, Field, Loading } from '../../../../components/ui'
import { kindEmoji, makeStyles, useTheme } from '../../../../theme'

const MINUTES = [5, 10, 15, 20, 30, 45]

/** Teacher: title, time limit, and which lessons' quiz questions go into the test. */
export default function NewAssessmentScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>()
  const styles = useStyles()
  const { colors } = useTheme()
  const [lessons, setLessons] = useState<LessonSummary[] | null>(null)
  const [groups, setGroups] = useState<AgeGroup[]>([])
  const [title, setTitle] = useState('')
  const [minutes, setMinutes] = useState(10)
  const [picked, setPicked] = useState<number[]>([])
  const [search, setSearch] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([api.lessons(), api.ageGroups()])
      .then(([ls, gs]) => {
        setLessons(ls.filter((l) => l.has_quiz))
        setGroups(gs)
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load lessons'))
  }, [])

  const groupNames = useMemo(() => new Map(groups.map((g) => [g.id, g.name])), [groups])
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!lessons) return []
    return q
      ? lessons.filter(
          (l) =>
            l.title.toLowerCase().includes(q) ||
            (l.bible_passage ?? '').toLowerCase().includes(q) ||
            (groupNames.get(l.age_group_id) ?? '').toLowerCase().includes(q),
        )
      : lessons
  }, [lessons, search, groupNames])

  const toggle = (lessonId: number) =>
    setPicked((p) => (p.includes(lessonId) ? p.filter((x) => x !== lessonId) : [...p, lessonId]))

  const save = async () => {
    setBusy(true)
    setError(null)
    try {
      const created = await api.createAssessment(Number(id), {
        title: title.trim(),
        time_limit_minutes: minutes,
        lesson_ids: picked,
      })
      router.replace({
        pathname: '/classroom/[id]/assessments/[assessmentId]',
        params: { id: String(id), assessmentId: String(created.id) },
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create test')
      setBusy(false)
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: name ? `New test · ${name}` : 'New timed test' }} />

      <Field label="Title" value={title} onChangeText={setTitle} maxLength={120} placeholder="e.g. End of term test" />

      <Text style={styles.heading}>Time limit</Text>
      <View style={styles.chips}>
        {MINUTES.map((m) => (
          <Pressable
            key={m}
            accessibilityRole="radio"
            accessibilityState={{ selected: m === minutes }}
            onPress={() => setMinutes(m)}
            style={[styles.chip, m === minutes && styles.selected]}
          >
            <Text style={[styles.chipText, m === minutes && { color: colors.primaryText }]}>{m} min</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.heading}>Questions from these lessons {picked.length > 0 ? `(${picked.length})` : ''}</Text>
      <Text style={styles.muted}>Each lesson’s quiz questions are copied into the test, in the order you pick.</Text>
      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder="Search lessons"
        placeholderTextColor={colors.muted}
        style={styles.search}
      />
      {!lessons ? (
        error ? <ErrorText message={error} /> : <Loading />
      ) : (
        <View style={{ gap: 8 }}>
          {filtered.slice(0, 50).map((l) => {
            const order = picked.indexOf(l.id)
            const selected = order >= 0
            return (
              <Pressable
                key={l.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: selected }}
                onPress={() => toggle(l.id)}
                style={[styles.lesson, selected && styles.selected]}
              >
                <Text style={styles.emoji}>{selected ? `${order + 1}` : kindEmoji[l.kind]}</Text>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.title, selected && { color: colors.primaryText }]}>{l.title}</Text>
                  <Text style={[styles.muted, selected && { color: colors.primaryText }]}>
                    {[groupNames.get(l.age_group_id), l.bible_passage].filter(Boolean).join(' · ')}
                  </Text>
                </View>
              </Pressable>
            )
          })}
          {filtered.length === 0 && <Text style={styles.muted}>No lessons with quizzes match.</Text>}
        </View>
      )}

      <ErrorText message={error} />
      <Button
        title={busy ? 'Creating…' : 'Create test'}
        onPress={save}
        disabled={busy || !title.trim() || picked.length === 0}
      />
      <Text style={styles.muted}>It’s saved as a draft. You open it in class when everyone’s ready.</Text>
    </ScrollView>
  )
}

const useStyles = makeStyles((colors) => ({
  container: { padding: 16, gap: 12, paddingBottom: 48 },
  heading: { fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 8 },
  muted: { fontSize: 13, color: colors.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 99,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
  },
  chipText: { fontSize: 15, fontWeight: '700', color: colors.text },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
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
  emoji: { fontSize: 20, fontWeight: '800', width: 28, textAlign: 'center', color: colors.text },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
}))
