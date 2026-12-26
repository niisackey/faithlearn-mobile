import { Redirect, Tabs } from 'expo-router'
import { TabBar } from '../../components/TabBar'
import { useSession } from '../../state/session'
import { useTheme } from '../../theme'

const icons = { index: 'home', lessons: 'book', leaderboard: 'trophy', profile: 'user' } as const

export default function TabsLayout() {
  const { ready, hasIdentity } = useSession()
  const { colors } = useTheme()
  if (ready && !hasIdentity) return <Redirect href="/welcome" />

  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} icons={icons} />}
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTitleStyle: { color: colors.text },
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', headerShown: false }} />
      <Tabs.Screen name="lessons" options={{ title: 'Lessons' }} />
      <Tabs.Screen name="leaderboard" options={{ title: 'Leaderboard' }} />
      <Tabs.Screen name="profile" options={{ title: 'Me' }} />
    </Tabs>
  )
}
