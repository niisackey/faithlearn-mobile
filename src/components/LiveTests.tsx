import { useCallback, useState } from 'react'
import { router, useFocusEffect } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { api } from '../api/client'
import type { MyAssessment } from '../api/types'
import { useSession } from '../state/session'
import { makeStyles, useTheme } from '../theme'

/** Learner's timed tests: a "live now" card for open ones, plus recent results. Hidden when there are none. */
export function LiveTests() {
  const { user } = useSession()
  const { colors } = useTheme()
  const styles = useStyles()
  const [items, setItems] = useState<MyAssessment[]>([])
  const isLearner = user?.role === 'learner'

  useFocusEffect(
    useCallback(() => {
      if (!isLearner) return
      api.myAssessments().then(setItems).catch(() => {})
    }, [isLearner]),
  )

  if (!isLearner || items.length === 0) return null
  const live = items.filter((a) => a.status === 'open' && a.my_status !== 'submitted')
  const done = items.filter((a) => a.my_status === 'submitted').slice(0, 3)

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
      {done.length > 0 && (
        <View style={{ gap: 6 }}>
          <Text style={styles.section}>Test results</Text>
          {done.map((a) => (
            <View key={a.id} style={styles.result}>
              <Text style={styles.resultTitle}>{a.title}</Text>
              <Text style={[styles.resultScore, a.score === a.max_score && { color: colors.success }]}>
                {a.score}/{a.max_score}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}

const useStyles = makeStyles((colors) => ({
  live: { gap: 4, padding: 18, borderRadius: 20, backgroundColor: colors.success },
  liveBadge: { fontSize: 12, fontWeight: '800', letterSpacing: 1, color: '#FFFFFF' },
  liveTitle: { fontSize: 20, fontWeight: '800', color: '#FFFFFF' },
  liveMeta: { fontSize: 14, color: '#FFFFFF', opacity: 0.9 },
  liveCta: { fontSize: 16, fontWeight: '800', color: '#FFFFFF', marginTop: 6 },
  section: { fontSize: 20, fontWeight: '800', color: colors.text },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  resultTitle: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.text },
  resultScore: { fontSize: 16, fontWeight: '800', color: colors.text },
}))
