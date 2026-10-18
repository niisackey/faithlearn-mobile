import { useCallback, useState } from 'react'
import { router, useFocusEffect } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { api } from '../api/client'
import type { MyAssessment } from '../api/types'
import { useSession } from '../state/session'
import { makeStyles } from '../theme'

/** "Live now" cards for open tests the learner hasn't handed in. Results live under Me -> My grades. */
export function LiveTests() {
  const { user } = useSession()
  const styles = useStyles()
  const [items, setItems] = useState<MyAssessment[]>([])
  const isLearner = user?.role === 'learner'

  useFocusEffect(
    useCallback(() => {
      if (!isLearner) return
      api.myAssessments().then(setItems).catch(() => {})
    }, [isLearner]),
  )

  const live = items.filter((a) => a.status === 'open' && a.my_status !== 'submitted')
  if (!isLearner || live.length === 0) return null

  return (
    <View style={{ gap: 10 }}>
      {live.map((a) => (
        <Pressable
          key={a.id}
          accessibilityRole="button"
          onPress={() => router.push(`/assessment/${a.id}`)}
          style={({ pressed }) => [styles.live, pressed && { transform: [{ scale: 0.98 }] }]}
        >
          <Text style={styles.liveBadge}>● LIVE TEST</Text>
          <Text style={styles.liveTitle}>{a.title}</Text>
          <Text style={styles.liveMeta}>
            {a.classroom_name} · {a.question_count} questions · {a.time_limit_minutes} min
          </Text>
          <Text style={styles.liveCta}>{a.my_status === 'in_progress' ? 'Continue →' : 'Start →'}</Text>
        </Pressable>
      ))}
    </View>
  )
}

const useStyles = makeStyles((colors) => ({
  live: { gap: 4, padding: 18, borderRadius: 20, backgroundColor: colors.success },
  liveBadge: { fontSize: 12, fontWeight: '800', letterSpacing: 1, color: '#FFFFFF' },
  liveTitle: { fontSize: 20, fontWeight: '800', color: '#FFFFFF' },
  liveMeta: { fontSize: 14, color: '#FFFFFF', opacity: 0.9 },
  liveCta: { fontSize: 16, fontWeight: '800', color: '#FFFFFF', marginTop: 6 },
}))
