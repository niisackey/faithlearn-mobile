import { useCallback, useState } from 'react'
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router'
import { ScrollView, Text, View } from 'react-native'
import { api } from '../../api/client'
import type { Lesson } from '../../api/types'
import { LessonMedia } from '../../components/LessonMedia'
import { Button, Centered, ErrorText, Loading } from '../../components/ui'
import { useSession } from '../../state/session'
import { kindEmoji, kindLabel, makeStyles, useTheme } from '../../theme'

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { colors } = useTheme()
  const styles = useStyles()
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [justDone, setJustDone] = useState(false)
  const [marking, setMarking] = useState(false)
  const { user } = useSession()
  // Teachers browse lessons to plan; only learners (and guests) track completion.
  const tracksProgress = user?.role !== 'teacher' && user?.role !== 'admin'

  const markDone = async () => {
    if (!lesson) return
    setMarking(true)
    try {
      await api.completeLesson(lesson.id)
      setLesson({ ...lesson, completed: true })
      setJustDone(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save')
    } finally {
      setMarking(false)
    }
  }

  // Reload on focus so coming back from the quiz shows the score.
  useFocusEffect(
    useCallback(() => {
      api
        .lesson(Number(id))
        .then(setLesson)
        .catch((e) => setError(e instanceof Error ? e.message : 'Could not load lesson'))
    }, [id]),
  )

  if (error)
    return (
      <Centered>
        <ErrorText message={error} />
      </Centered>
    )
  if (!lesson) return <Loading />

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: kindLabel[lesson.kind] }} />
      <Text style={[styles.kind, { color: colors.kind[lesson.kind] }]}>
        {kindEmoji[lesson.kind]} {kindLabel[lesson.kind]}
      </Text>
      <Text style={styles.title}>{lesson.title}</Text>
      {lesson.bible_passage && <Text style={styles.passage}>{lesson.bible_passage}</Text>}

      {lesson.media_url && <LessonMedia url={lesson.media_url} />}

      {lesson.body && <Text style={styles.body}>{lesson.body}</Text>}

      {lesson.memory_verse && (
        <View style={styles.verse}>
          <Text style={styles.verseLabel}>Memory verse</Text>
          <Text style={styles.verseText}>{lesson.memory_verse}</Text>
        </View>
      )}

      {lesson.has_quiz && lesson.best_score !== null && tracksProgress ? (
        <View style={styles.done}>
          <Text style={styles.doneTitle}>✓ Lesson complete</Text>
          <Text style={styles.doneText}>
            Quiz score: {lesson.best_score}/{lesson.max_score} ⭐
          </Text>
        </View>
      ) : lesson.has_quiz ? (
        <Button title="Take the quiz ⭐" onPress={() => router.push(`/quiz/${lesson.id}`)} />
      ) : !tracksProgress ? null : lesson.completed ? (
        <View style={styles.done}>
          <Text style={styles.doneTitle}>✓ Lesson complete</Text>
          {justDone && <Text style={styles.doneText}>Well done! +5 points 🎉</Text>}
        </View>
      ) : (
        <Button title={marking ? 'Saving…' : "I'm done ✓"} onPress={markDone} disabled={marking} />
      )}
    </ScrollView>
  )
}

const useStyles = makeStyles((colors) => ({
  container: { padding: 20, gap: 16, paddingBottom: 48 },
  kind: { fontSize: 15, fontWeight: '700', textTransform: 'uppercase' },
  title: { fontSize: 28, fontWeight: '800', color: colors.text },
  passage: { fontSize: 16, color: colors.muted, marginTop: -8 },
  body: { fontSize: 19, lineHeight: 30, color: colors.text },
  verse: { backgroundColor: colors.verseBg, borderRadius: 16, padding: 18, gap: 6 },
  verseLabel: { fontSize: 13, fontWeight: '800', color: colors.verseLabel, textTransform: 'uppercase' },
  verseText: { fontSize: 19, lineHeight: 28, fontStyle: 'italic', color: colors.text },
  done: { alignItems: 'center', gap: 4, padding: 18, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.success },
  doneTitle: { fontSize: 18, fontWeight: '800', color: colors.success },
  doneText: { fontSize: 16, color: colors.text },
}))
