import { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { api } from '../api/client'
import type { AgeGroup } from '../api/types'
import { makeStyles, useTheme } from '../theme'
import { ErrorText } from './ui'

export const ageRangeLabel = (g: AgeGroup) => (g.max_age >= 120 ? `${g.min_age}+` : `${g.min_age}–${g.max_age}`)

/** The age groups admins set up on the dashboard, as tappable cards. */
export function AgeGroupPicker({ value, onChange }: { value: number | null; onChange: (id: number) => void }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const [groups, setGroups] = useState<AgeGroup[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .ageGroups()
      .then(setGroups)
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load age groups'))
  }, [])

  if (error) return <ErrorText message={error} />
  if (!groups) return <ActivityIndicator color={colors.primary} />

  return (
    <View style={styles.list} accessibilityRole="radiogroup">
      {groups.map((g) => {
        const selected = value === g.id
        return (
          <Pressable
            key={g.id}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(g.id)}
            style={[styles.card, selected && styles.cardSelected]}
          >
            <Text style={[styles.name, selected && styles.selectedText]}>{g.name}</Text>
            <Text style={[styles.range, selected && styles.selectedText]}>Ages {ageRangeLabel(g)}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const useStyles = makeStyles((colors) => ({
  list: { gap: 10 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 18,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
  },
  cardSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  name: { fontSize: 18, fontWeight: '700', color: colors.text },
  range: { fontSize: 15, fontWeight: '600', color: colors.muted },
  selectedText: { color: colors.primaryText },
}))
