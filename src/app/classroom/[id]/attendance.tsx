import { useCallback, useEffect, useState } from 'react'
import { Stack, useLocalSearchParams } from 'expo-router'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { api } from '../../../api/client'
import type { AttendanceDetail, AttendanceSummary } from '../../../api/types'
import { Button, ErrorText, Loading } from '../../../components/ui'
import { makeStyles, useTheme } from '../../../theme'
import { addDays, dayLabel, isoDay } from '../../../utils/dates'

/** Teacher marks who's present for a day; past sessions listed below. */
export default function AttendanceScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>()
  const classroomId = Number(id)
  const styles = useStyles()
  const { colors } = useTheme()
  const today = isoDay()
  const [day, setDay] = useState(today)
  const [detail, setDetail] = useState<AttendanceDetail | null>(null)
  const [present, setPresent] = useState<Set<number>>(new Set())
  const [history, setHistory] = useState<AttendanceSummary[]>([])
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadHistory = useCallback(
    () => api.attendanceSessions(classroomId).then(setHistory).catch(() => {}),
    [classroomId],
  )

  // Changing the date clears the old day's state; the effect below loads the new day.
  const goTo = (d: string) => {
    setDetail(null)
    setMessage(null)
    setError(null)
    setDay(d)
  }

  useEffect(() => {
    let cancelled = false
    api
      .attendance(classroomId, day)
      .then((d) => {
        if (cancelled) return
        setDetail(d)
        setPresent(new Set(d.entries.filter((e) => e.present).map((e) => e.user_id)))
        setDirty(false)
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : 'Could not load attendance'))
    return () => {
      cancelled = true
    }
  }, [classroomId, day])

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  const toggle = (userId: number) => {
    setPresent((p) => {
      const next = new Set(p)
      if (next.has(userId)) next.delete(userId)
      else next.add(userId)
      return next
    })
    setDirty(true)
    setMessage(null)
  }

  const markAll = () => {
    setPresent(new Set(detail?.entries.map((e) => e.user_id) ?? []))
    setDirty(true)
    setMessage(null)
  }

  const save = async () => {
    setBusy(true)
    setError(null)
    try {
      const saved = await api.saveAttendance(classroomId, day, [...present])
      setDetail(saved)
      setDirty(false)
      setMessage(`Saved: ${present.size} of ${saved.entries.length} present`)
      loadHistory()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save attendance')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: name ? `Attendance · ${name}` : 'Attendance' }} />

      <View style={styles.dateBar}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous day" onPress={() => goTo(addDays(day, -1))} hitSlop={10}>
          <Text style={styles.arrow}>‹</Text>
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.date}>{dayLabel(day)}</Text>
          <Text style={styles.muted}>{detail ? (detail.saved ? 'Recorded' : 'Not recorded yet') : ' '}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next day"
          disabled={day >= today}
          onPress={() => goTo(addDays(day, 1))}
          hitSlop={10}
        >
          <Text style={[styles.arrow, day >= today && { opacity: 0.25 }]}>›</Text>
        </Pressable>
      </View>

      {!detail ? (
        error ? <ErrorText message={error} /> : <Loading />
      ) : detail.entries.length === 0 ? (
        <Text style={styles.empty}>No learners in this class yet.</Text>
      ) : (
        <>
          <View style={styles.row}>
            <Text style={styles.heading}>
              {present.size} of {detail.entries.length} present
            </Text>
            <Pressable accessibilityRole="button" onPress={markAll} hitSlop={8}>
              <Text style={styles.link}>Mark all present</Text>
            </Pressable>
          </View>

          {detail.entries.map((e) => {
            const here = present.has(e.user_id)
            return (
              <Pressable
                key={e.user_id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: here }}
                onPress={() => toggle(e.user_id)}
                style={[styles.learner, here && styles.learnerHere]}
              >
                <View style={[styles.check, here && { backgroundColor: colors.success, borderColor: colors.success }]}>
                  {here && <Text style={styles.tick}>✓</Text>}
                </View>
                <Text style={styles.name}>{e.display_name}</Text>
                <Text style={[styles.status, { color: here ? colors.success : colors.muted }]}>
                  {here ? 'Present' : detail.saved && e.present === false ? 'Absent' : ''}
                </Text>
              </Pressable>
            )
          })}

          <ErrorText message={error} />
          {message && <Text style={styles.saved}>{message}</Text>}
          <Button
            title={busy ? 'Saving…' : detail.saved ? 'Update attendance' : 'Save attendance'}
            onPress={save}
            disabled={busy || (!dirty && detail.saved)}
          />
        </>
      )}

      {history.length > 0 && (
        <View style={{ gap: 8, marginTop: 16 }}>
          <Text style={styles.heading}>Past sessions</Text>
          {history.map((s) => (
            <Pressable
              key={s.date}
              accessibilityRole="button"
              onPress={() => goTo(s.date)}
              style={[styles.history, s.date === day && styles.historyActive]}
            >
              <Text style={styles.name}>{dayLabel(s.date)}</Text>
              <Text style={styles.muted}>
                {s.present_count}/{s.total} present
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </ScrollView>
  )
}

const useStyles = makeStyles((colors) => ({
  container: { padding: 16, gap: 10, paddingBottom: 48 },
  dateBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    marginBottom: 6,
  },
  arrow: { fontSize: 34, fontWeight: '700', color: colors.primary, paddingHorizontal: 10 },
  date: { fontSize: 20, fontWeight: '800', color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heading: { fontSize: 15, fontWeight: '700', color: colors.muted },
  link: { fontSize: 15, fontWeight: '700', color: colors.primary },
  empty: { textAlign: 'center', color: colors.muted, fontSize: 16, marginTop: 24 },
  learner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
  },
  learnerHere: { borderColor: colors.success },
  check: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tick: { color: '#FFFFFF', fontSize: 18, fontWeight: '800', lineHeight: 20 },
  name: { flex: 1, fontSize: 17, fontWeight: '600', color: colors.text },
  status: { fontSize: 14, fontWeight: '700' },
  muted: { fontSize: 14, color: colors.muted },
  saved: { fontSize: 15, color: colors.success, textAlign: 'center' },
  history: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  historyActive: { borderColor: colors.primary, borderWidth: 2 },
}))
