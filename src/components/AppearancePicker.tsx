import { Pressable, Text, View } from 'react-native'
import { makeStyles, useTheme, type ThemePreference } from '../theme'

const options: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

/** Segmented System / Light / Dark switch. */
export function AppearancePicker() {
  const { preference, setPreference } = useTheme()
  const styles = useStyles()

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Appearance</Text>
      <View style={styles.segments} accessibilityRole="radiogroup">
        {options.map((o) => {
          const selected = preference === o.value
          return (
            <Pressable
              key={o.value}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => setPreference(o.value)}
              style={[styles.segment, selected && styles.segmentSelected]}
            >
              <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>{o.label}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

const useStyles = makeStyles((colors) => ({
  card: { gap: 12, padding: 16, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  title: { fontSize: 18, fontWeight: '700', color: colors.text },
  segments: { flexDirection: 'row', padding: 4, borderRadius: 14, backgroundColor: colors.bg, gap: 4 },
  segment: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 10 },
  segmentSelected: { backgroundColor: colors.primary },
  segmentText: { fontSize: 15, fontWeight: '600', color: colors.muted },
  segmentTextSelected: { color: colors.primaryText },
}))
