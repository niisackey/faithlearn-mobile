import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { router, Stack } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle, Defs, Path, Polygon, RadialGradient, Rect, Stop, LinearGradient as SvgGradient } from 'react-native-svg'

const C = {
  bgTop: '#0F0C22',
  bgMid: '#16122C',
  bgBottom: '#231A2C',
  primary: '#6C63E8',
  gold: '#E9C27B',
  goldDeep: '#C9A66B',
  text: '#FFFFFF',
  sub: '#C8C5E3',
  hillBack: '#1B1735',
  hillFront: '#131029',
  path: '#2B2650',
}

// Twinkling stars: position as a fraction of the screen, size, and how fast each one pulses.
const STARS = [
  [0.1, 0.11, 3, 1700], [0.24, 0.07, 2, 2300], [0.64, 0.05, 2, 1900], [0.77, 0.085, 3, 2600],
  [0.9, 0.15, 2, 2100], [0.16, 0.23, 2, 2500], [0.86, 0.28, 3, 1600], [0.06, 0.37, 2, 2200],
  [0.94, 0.42, 2, 2800], [0.36, 0.13, 2, 2000], [0.52, 0.2, 2, 2400], [0.7, 0.33, 2, 1800],
] as const

function useLoop(enabled: boolean, duration: number, delay = 0) {
  const [value] = useState(() => new Animated.Value(0))
  useEffect(() => {
    if (!enabled) return
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(value, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(value, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [enabled, duration, delay, value])
  return value
}

function Star({ x, y, size, speed, animate }: { x: number; y: number; size: number; speed: number; animate: boolean }) {
  const t = useLoop(animate, speed, (x * 3000) % 1500)
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: size,
        height: size,
        borderRadius: size,
        backgroundColor: '#FFFFFF',
        opacity: animate ? t.interpolate({ inputRange: [0, 1], outputRange: [0.25, 1] }) : 0.7,
      }}
    />
  )
}

function Sparkle({ x, y, size, animate }: { x: number; y: number; size: number; animate: boolean }) {
  const t = useLoop(animate, 2200, size * 90)
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: x - size / 2,
        top: y - size / 2,
        opacity: animate ? t.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }) : 1,
        transform: animate ? [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.15] }) }] : [],
      }}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0 Z" fill={C.gold} />
      </Svg>
    </Animated.View>
  )
}

/** The scene behind the content: light rays, glow, hills with a winding path, and the cross. */
function Scene({ width, height, animate }: { width: number; height: number; animate: boolean }) {
  const baseX = width / 2
  const baseY = height * 0.7
  const rays = useLoop(animate, 4000)
  const glow = useLoop(animate, 3000, 400)
  const [rise] = useState(() => new Animated.Value(animate ? 0 : 1))
  useEffect(() => {
    if (!animate) return
    Animated.timing(rise, { toValue: 1, duration: 1100, delay: 250, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }).start()
  }, [animate, rise])

  // Fan of light beams from the cross up to the top edge.
  const beams = useMemo(() => {
    const spread = width * 1.6
    return Array.from({ length: 9 }, (_, i) => {
      const cx = baseX - spread / 2 + (spread / 8) * i
      const half = width * (i % 2 === 0 ? 0.045 : 0.03)
      return `${baseX - 4},${baseY} ${cx - half},0 ${cx + half},0 ${baseX + 4},${baseY}`
    })
  }, [width, baseX, baseY])

  const crossH = height * 0.13
  const crossW = crossH * 0.62
  const beam = 9

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: animate ? rays.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) : 0.85 }]}>
        <Svg width={width} height={height}>
          <Defs>
            <SvgGradient id="ray" x1="0" y1="1" x2="0" y2="0">
              <Stop offset="0" stopColor="#F5D9A0" stopOpacity="0.32" />
              <Stop offset="0.6" stopColor="#F5D9A0" stopOpacity="0.08" />
              <Stop offset="1" stopColor="#F5D9A0" stopOpacity="0" />
            </SvgGradient>
          </Defs>
          {beams.map((points, i) => (
            <Polygon key={i} points={points} fill="url(#ray)" />
          ))}
        </Svg>
      </Animated.View>

      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { transform: animate ? [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.08] }) }] : [] },
        ]}
      >
        <Svg width={width} height={height}>
          <Defs>
            <RadialGradient id="glow" cx={baseX} cy={baseY} r={width * 0.42} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#E9B96E" stopOpacity="0.55" />
              <Stop offset="0.45" stopColor="#B88A55" stopOpacity="0.22" />
              <Stop offset="1" stopColor="#B88A55" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx={baseX} cy={baseY} r={width * 0.42} fill="url(#glow)" />
        </Svg>
      </Animated.View>

      {/* Cross rising from the hilltop. */}
      <Animated.View
        style={{
          position: 'absolute',
          left: baseX - crossW / 2,
          top: baseY - crossH + 14,
          opacity: rise,
          transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [crossH * 0.6, 0] }) }],
        }}
      >
        <Svg width={crossW} height={crossH}>
          <Rect x={crossW / 2 - beam / 2} y={1} width={beam} height={crossH - 2} rx={2} fill="#0C0A16" stroke={C.goldDeep} strokeWidth={1.5} />
          <Rect x={1} y={crossH * 0.26} width={crossW - 2} height={beam} rx={2} fill="#0C0A16" stroke={C.goldDeep} strokeWidth={1.5} />
        </Svg>
      </Animated.View>

      {/* Hills and the winding path down from the cross. */}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Path
          d={`M0 ${baseY + 40} C ${width * 0.25} ${baseY + 5}, ${width * 0.4} ${baseY + 10}, ${baseX} ${baseY + 6} S ${width * 0.8} ${baseY + 10}, ${width} ${baseY - 10} L ${width} ${height} L 0 ${height} Z`}
          fill={C.hillBack}
        />
        <Path
          d={`M0 ${baseY + 90} C ${width * 0.3} ${baseY + 55}, ${width * 0.65} ${baseY + 120}, ${width} ${baseY + 70} L ${width} ${height} L 0 ${height} Z`}
          fill={C.hillFront}
        />
        <Path
          d={`M ${baseX} ${baseY + 10} C ${baseX - 10} ${baseY + 70}, ${baseX + 50} ${baseY + 110}, ${baseX + 20} ${baseY + 170} S ${baseX - 90} ${height - 60}, ${baseX - 40} ${height}`}
          stroke={C.path}
          strokeWidth={26}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d={`M ${baseX} ${baseY + 10} C ${baseX - 10} ${baseY + 70}, ${baseX + 50} ${baseY + 110}, ${baseX + 20} ${baseY + 170} S ${baseX - 90} ${height - 60}, ${baseX - 40} ${height}`}
          stroke="#3A3466"
          strokeWidth={2}
          strokeDasharray="6 14"
          fill="none"
        />
      </Svg>
    </View>
  )
}

/** The app icon: a book on a rounded tile with a star badge. */
function AppIcon({ size, animate }: { size: number; animate: boolean }) {
  const float = useLoop(animate, 2600, 900)
  const [pop] = useState(() => new Animated.Value(animate ? 0 : 1))
  const [badge] = useState(() => new Animated.Value(animate ? 0 : 1))
  useEffect(() => {
    if (!animate) return
    Animated.sequence([
      Animated.spring(pop, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }),
      Animated.spring(badge, { toValue: 1, friction: 4, tension: 80, useNativeDriver: true }),
    ]).start()
  }, [animate, pop, badge])

  const badgeSize = size * 0.32
  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        opacity: pop,
        transform: [
          { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) },
          { translateY: animate ? float.interpolate({ inputRange: [0, 1], outputRange: [-5, 5] }) : 0 },
        ],
      }}
    >
      <View style={[styles.iconHalo, { width: size * 1.18, height: size * 1.18, borderRadius: size * 0.36, left: -size * 0.09, top: -size * 0.09 }]} />
      <View style={[styles.iconTile, { width: size, height: size, borderRadius: size * 0.3 }]}>
        <Svg width={size * 0.56} height={size * 0.56} viewBox="0 0 64 64">
          <Path
            d="M30 14 C22 9 12 9 6 12 C5 12.5 4 13.5 4 15 L4 50 C4 52 6 53 8 52 C14 50 22 50 30 54 Z M34 14 C42 9 52 9 58 12 C59 12.5 60 13.5 60 15 L60 50 C60 52 58 53 56 52 C50 50 42 50 34 54 Z"
            fill="#FFFFFF"
          />
        </Svg>
      </View>
      <Animated.View
        style={[
          styles.badge,
          {
            width: badgeSize,
            height: badgeSize,
            borderRadius: badgeSize,
            right: -badgeSize * 0.3,
            top: -badgeSize * 0.3,
            transform: [
              { scale: badge },
              { rotate: badge.interpolate({ inputRange: [0, 1], outputRange: ['-180deg', '0deg'] }) },
            ],
          },
        ]}
      >
        <Svg width={badgeSize * 0.56} height={badgeSize * 0.56} viewBox="0 0 24 24">
          <Path d="M12 2 L14.9 8.6 L22 9.3 L16.6 14 L18.2 21 L12 17.3 L5.8 21 L7.4 14 L2 9.3 L9.1 8.6 Z" fill="#FFFFFF" />
        </Svg>
      </Animated.View>
    </Animated.View>
  )
}

/** Fades and slides a block up after `delay` ms. */
function Rise({ delay, animate, children }: { delay: number; animate: boolean; children: ReactNode }) {
  const [t] = useState(() => new Animated.Value(animate ? 0 : 1))
  useEffect(() => {
    if (!animate) return
    Animated.timing(t, { toValue: 1, duration: 650, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start()
  }, [animate, delay, t])
  return (
    <Animated.View style={{ opacity: t, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }}>
      {children}
    </Animated.View>
  )
}

/** First screen for someone new: what faithlearn is, then "Get started" or "I have an account". */
export default function Welcome() {
  const { width, height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  // Respect "Reduce Motion": show everything still, with no looping animations.
  const [animate, setAnimate] = useState<boolean | null>(null)
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => setAnimate(!reduce))
      .catch(() => setAnimate(true))
  }, [])

  const iconSize = Math.min(width * 0.3, 132)

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <LinearGradient colors={[C.bgTop, C.bgMid, C.bgBottom, C.bgMid]} locations={[0, 0.4, 0.72, 1]} style={StyleSheet.absoluteFill} />
      {animate !== null && (
        <>
          {STARS.map(([x, y, size, speed], i) => (
            <Star key={i} x={x * width} y={y * height} size={size} speed={speed} animate={animate} />
          ))}
          <Sparkle x={width * 0.82} y={height * 0.2} size={22} animate={animate} />
          <Sparkle x={width * 0.18} y={height * 0.32} size={16} animate={animate} />
          <Scene width={width} height={height} animate={animate} />

          <View style={[styles.content, { paddingTop: insets.top + height * 0.08 }]}>
            <AppIcon size={iconSize} animate={animate} />
            <Rise delay={500} animate={animate}>
              <Text style={styles.title} accessibilityRole="header">
                Faithlearn
              </Text>
            </Rise>
            <Rise delay={700} animate={animate}>
              <Text style={styles.subtitle}>
                Bible stories, videos, songs and quizzes for children and their Sunday school teachers.
              </Text>
            </Rise>
            <Rise delay={900} animate={animate}>
              <Text style={styles.verse}>
                “Thy word is a lamp unto my feet, and a light unto my path.”
                <Text style={styles.reference}> Psalm 119:105</Text>
              </Text>
            </Rise>
          </View>

          <View style={[styles.actions, { paddingBottom: insets.bottom + 18 }]}>
            <Rise delay={1150} animate={animate}>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/onboarding')}
                style={({ pressed }) => [styles.primary, pressed && { transform: [{ scale: 0.98 }], opacity: 0.92 }]}
              >
                <Text style={styles.primaryText}>Get started  →</Text>
              </Pressable>
            </Rise>
            <Rise delay={1300} animate={animate}>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/auth/login')}
                style={({ pressed }) => [styles.secondary, pressed && { opacity: 0.7 }]}
              >
                <Text style={styles.secondaryText}>I have an account</Text>
              </Pressable>
            </Rise>
            <Rise delay={1450} animate={animate}>
              <Text style={styles.footnote}>No sign-up needed to start learning</Text>
            </Rise>
          </View>
        </>
      )}
    </View>
  )
}

const serif = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' })
const sans = Platform.select({ ios: 'System', android: 'sans-serif', default: 'system-ui' })

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bgTop },
  content: { alignItems: 'center', paddingHorizontal: 28, gap: 14 },
  iconHalo: { position: 'absolute', backgroundColor: 'rgba(108, 99, 232, 0.22)' },
  iconTile: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.primary,
    shadowColor: C.primary,
    shadowOpacity: 0.6,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  badge: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0A11B',
    borderWidth: 3,
    borderColor: C.bgTop,
  },
  title: { fontSize: 50, fontWeight: '900', color: C.text, letterSpacing: -1, marginTop: 18, textAlign: 'center' },
  subtitle: { fontSize: 17, lineHeight: 25, color: C.sub, textAlign: 'center' },
  verse: { fontSize: 17, lineHeight: 25, fontStyle: 'italic', fontFamily: serif, color: C.gold, textAlign: 'center', marginTop: 4 },
  reference: { fontSize: 14, fontStyle: 'normal', fontFamily: sans, color: C.goldDeep },
  actions: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 24, gap: 14 },
  primary: {
    alignItems: 'center',
    paddingVertical: 18,
    borderRadius: 22,
    backgroundColor: C.primary,
    shadowColor: C.primary,
    shadowOpacity: 0.55,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  primaryText: { fontSize: 19, fontWeight: '800', color: '#FFFFFF' },
  secondary: {
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(200, 197, 227, 0.28)',
    backgroundColor: 'rgba(15, 12, 34, 0.55)',
  },
  secondaryText: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  footnote: { fontSize: 14, color: 'rgba(200, 197, 227, 0.75)', textAlign: 'center' },
})
