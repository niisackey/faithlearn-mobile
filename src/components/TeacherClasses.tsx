import { useCallback, useState } from 'react'
import { router, useFocusEffect } from 'expo-router'
import { Alert, Platform, Pressable, Share, Text, View } from 'react-native'
import { api } from '../api/client'
import type { Classroom } from '../api/types'
import { makeStyles } from '../theme'
import { Button, ErrorText, Field } from './ui'

function confirmDelete(name: string): Promise<boolean> {
  const message = `Delete ${name}? Learners lose this class leaderboard.`
  if (Platform.OS === 'web') return Promise.resolve(globalThis.confirm?.(message) ?? false)
  return new Promise((resolve) =>
    Alert.alert('Delete class', message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Delete', style: 'destructive', onPress: () => resolve(true) },
    ]),
  )
}

/** "My classes" for teachers: create a class, share its join code, see how many learners joined. */
export function TeacherClasses({ teacherId }: { teacherId: number }) {
  const styles = useStyles()
  const [classes, setClasses] = useState<Classroom[] | null>(null)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useFocusEffect(
    useCallback(() => {
      api
        .myClassrooms()
        .then((rooms) => setClasses(rooms.filter((r) => r.teacher_id === teacherId)))
        .catch((e) => setError(e instanceof Error ? e.message : 'Could not load classes'))
    }, [teacherId]),
  )

  const create = async () => {
    setBusy(true)
    setError(null)
    try {
      const room = await api.createClassroom(name.trim())
      setClasses((cs) => [...(cs ?? []), room].sort((a, b) => a.name.localeCompare(b.name)))
      setName('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create class')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (room: Classroom) => {
    if (!(await confirmDelete(room.name))) return
    try {
      await api.deleteClassroom(room.id)
      setClasses((cs) => cs?.filter((c) => c.id !== room.id) ?? null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not delete class')
    }
  }

  const share = (room: Classroom) =>
    Share.share({ message: `Join ${room.name} on faithlearn! Open the app, go to Me, and enter code ${room.join_code}` })

  return (
    <View style={styles.card}>
      <Text style={styles.title}>My classes</Text>
      <Text style={styles.muted}>Create a class and share its code. Learners enter it under Me → Join your class.</Text>

      {classes?.map((room) => (
        <View key={room.id} style={styles.room}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Open ${room.name}`}
            style={({ pressed }) => [{ flex: 1, gap: 2 }, pressed && { opacity: 0.6 }]}
            onPress={() =>
              router.push({
                pathname: '/classroom/[id]',
                params: { id: String(room.id), name: room.name, code: room.join_code },
              })
            }
          >
            <Text style={styles.roomName}>{room.name} ›</Text>
            <Text style={styles.muted}>
              {room.member_count ?? 0} {room.member_count === 1 ? 'learner' : 'learners'} · tap to see progress
            </Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Share code for ${room.name}`} onPress={() => share(room)}>
            <Text style={styles.code}>{room.join_code}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${room.name}`} onPress={() => remove(room)} hitSlop={8}>
            <Text style={styles.delete}>✕</Text>
          </Pressable>
        </View>
      ))}
      {classes?.length === 0 && <Text style={styles.muted}>No classes yet.</Text>}

      <Field label="New class name" value={name} onChangeText={setName} maxLength={120} placeholder="e.g. Sunday Juniors" />
      <ErrorText message={error} />
      <Button title={busy ? 'Creating…' : 'Create class'} onPress={create} disabled={!name.trim() || busy} />
    </View>
  )
}

const useStyles = makeStyles((colors) => ({
  card: { gap: 12, padding: 16, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  title: { fontSize: 18, fontWeight: '700', color: colors.text },
  muted: { fontSize: 14, color: colors.muted },
  room: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.bg,
  },
  roomName: { fontSize: 16, fontWeight: '700', color: colors.text },
  code: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 2,
    color: colors.primary,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.primary,
    overflow: 'hidden',
  },
  delete: { fontSize: 18, color: colors.muted, paddingHorizontal: 4 },
}))
