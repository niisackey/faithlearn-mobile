import type { ReactNode } from 'react'
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native'
import { makeStyles, useTheme } from '../theme'

export function Button({
  title,
  onPress,
  disabled,
  variant = 'primary',
  style,
}: {
  title: string
  onPress: () => void
  disabled?: boolean
  variant?: 'primary' | 'secondary'
  style?: ViewStyle
}) {
  const secondary = variant === 'secondary'
  const { colors } = useTheme()
  const styles = useStyles()
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.buttonSecondary,
        (pressed || disabled) && { opacity: 0.6 },
        style,
      ]}
    >
      <Text style={[styles.buttonText, secondary && { color: colors.primary }]}>{title}</Text>
    </Pressable>
  )
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const { colors } = useTheme()
  const styles = useStyles()
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput placeholderTextColor={colors.muted} style={styles.input} {...props} />
    </View>
  )
}

export function Centered({ children }: { children: ReactNode }) {
  const styles = useStyles()
  return <View style={styles.centered}>{children}</View>
}

export function Loading() {
  const { colors } = useTheme()
  return (
    <Centered>
      <ActivityIndicator size="large" color={colors.primary} />
    </Centered>
  )
}

export function ErrorText({ message }: { message: string | null }) {
  const styles = useStyles()
  return message ? <Text style={styles.error}>{message}</Text> : null
}

const useStyles = makeStyles((colors) => ({
  button: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  buttonSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: colors.primary,
  },
  buttonText: { color: colors.primaryText, fontSize: 18, fontWeight: '700' },
  label: { fontSize: 15, fontWeight: '600', color: colors.text },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    fontSize: 17,
    color: colors.text,
  },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.bg },
  error: { color: colors.danger, fontSize: 15 },
}))
