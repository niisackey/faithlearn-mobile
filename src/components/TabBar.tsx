import { useEffect, useState, type ComponentProps, type ReactNode } from 'react'
import { Animated, Platform, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BlurView } from 'expo-blur'
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect'
import type { Tabs } from 'expo-router'
import { makeStyles, useTheme } from '../theme'
import { Icon, type IconName } from './Icon'

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0]

const BAR_HEIGHT = 64
const PADDING = 6
const liquidGlass = isLiquidGlassAvailable()

/** Bottom space a tab screen's scroll content needs so it can scroll clear of the floating bar. */
export function useTabBarInset() {
  const insets = useSafeAreaInsets()
  return BAR_HEIGHT + Math.max(insets.bottom, 12) + 16
}

/** iOS 26 Liquid Glass; frosted blur on older iOS and web; translucent tint on Android. */
function GlassSurface({ style, children }: { style: StyleProp<ViewStyle>; children: ReactNode }) {
  const { dark } = useTheme()
  if (liquidGlass) {
    return (
      <GlassView style={style} glassEffectStyle="regular" colorScheme={dark ? 'dark' : 'light'} isInteractive>
        {children}
      </GlassView>
    )
  }
  if (Platform.OS === 'android') return <View style={style}>{children}</View>
  return (
    <BlurView style={style} intensity={80} tint={dark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'}>
      {children}
    </BlurView>
  )
}

// Floating glass capsule over the content, Instagram/Netflix style: icon-first tabs with a small
// label, and a lens that glides to the active tab.
export function TabBar({ state, descriptors, navigation, insets, icons }: TabBarProps & { icons: Record<string, IconName> }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const [rowWidth, setRowWidth] = useState(0)
  const [position] = useState(() => new Animated.Value(state.index))
  const tabWidth = rowWidth > 0 ? (rowWidth - PADDING * 2) / state.routes.length : 0

  useEffect(() => {
    Animated.spring(position, { toValue: state.index, useNativeDriver: true, damping: 18, stiffness: 180, mass: 0.8 }).start()
  }, [state.index, position])

  return (
    <View style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) }]} pointerEvents="box-none">
      <GlassSurface style={styles.bar}>
        <View style={styles.row} onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}>
          {tabWidth > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[styles.lens, { width: tabWidth, transform: [{ translateX: Animated.multiply(position, tabWidth) }] }]}
            />
          )}
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key]
            const label = options.title ?? route.name
            const focused = state.index === index

            const onPress = () => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true })
              if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params)
            }

            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={label}
                onPress={onPress}
                onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
                style={({ pressed }) => [styles.item, pressed && styles.pressed]}
              >
                <Icon name={icons[route.name]} solid={focused} size={23} color={focused ? colors.primary : colors.text} />
                <Text style={[styles.label, focused && styles.labelActive]} numberOfLines={1}>
                  {label}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </GlassSurface>
    </View>
  )
}

const useStyles = makeStyles((colors) => ({
  wrap: {
    position: 'absolute',
    left: 24,
    right: 24,
    borderRadius: BAR_HEIGHT / 2,
    ...Platform.select({
      ios: { shadowColor: colors.shadow, shadowOpacity: 0.12, shadowRadius: 20, shadowOffset: { width: 0, height: 10 } },
      web: { boxShadow: '0 10px 30px rgba(0, 0, 0, 0.12)' },
    }),
  },
  bar: {
    height: BAR_HEIGHT,
    borderRadius: BAR_HEIGHT / 2,
    overflow: 'hidden',
    backgroundColor: liquidGlass ? 'transparent' : colors.glass,
    borderWidth: liquidGlass ? 0 : StyleSheet.hairlineWidth,
    borderColor: colors.glassBorder,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    padding: PADDING,
  },
  lens: {
    position: 'absolute',
    top: PADDING,
    bottom: PADDING,
    left: PADDING,
    borderRadius: (BAR_HEIGHT - PADDING * 2) / 2,
    backgroundColor: colors.glassLens,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  pressed: {
    transform: [{ scale: 0.9 }],
  },
  label: {
    color: colors.text,
    fontSize: 10.5,
    fontWeight: '600',
    opacity: 0.75,
  },
  labelActive: {
    color: colors.primary,
    fontWeight: '700',
    opacity: 1,
  },
}))
