import { createElement } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import { useVideoPlayer, VideoView } from 'expo-video'
import { WebView } from 'react-native-webview'

export function youtubeId(url: string): string | null {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/)
  return match ? match[1] : null
}

// YouTube refuses to play embeds that don't identify the embedding site (Error 153, "video player
// configuration error"). So instead of opening the player URL directly, the WebView loads a tiny page
// served "from" our site that embeds the player with an origin and a referrer, as any website would.
const EMBED_ORIGIN = 'https://faithlearn.app'

function embedSrc(id: string) {
  const params = new URLSearchParams({ rel: '0', playsinline: '1', modestbranding: '1', origin: EMBED_ORIGIN })
  return `https://www.youtube-nocookie.com/embed/${id}?${params}`
}

const embedPage = (id: string) => `<!doctype html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<meta name="referrer" content="strict-origin-when-cross-origin">
<style>html,body{margin:0;height:100%;background:#000;overflow:hidden}
iframe{position:absolute;inset:0;width:100%;height:100%;border:0}</style>
</head><body>
<iframe src="${embedSrc(id)}" title="Lesson video"
  allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
  referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</body></html>`

function YouTubeEmbed({ id }: { id: string }) {
  if (Platform.OS === 'web') {
    return createElement('iframe', {
      src: embedSrc(id),
      style: { border: 0, width: '100%', height: '100%' },
      allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen',
      referrerPolicy: 'strict-origin-when-cross-origin',
      allowFullScreen: true,
    })
  }
  return (
    <WebView
      source={{ html: embedPage(id), baseUrl: EMBED_ORIGIN }}
      originWhitelist={['*']}
      allowsFullscreenVideo
      allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false}
      setSupportMultipleWindows={false}
      style={{ flex: 1, backgroundColor: '#000' }}
    />
  )
}

function HostedVideo({ url }: { url: string }) {
  const player = useVideoPlayer(url)
  return <VideoView player={player} style={StyleSheet.absoluteFill} nativeControls contentFit="contain" />
}

/** Plays a lesson's media: YouTube links in an embed, uploaded files with the native player. */
export function LessonMedia({ url }: { url: string }) {
  const id = youtubeId(url)
  return <View style={styles.frame}>{id ? <YouTubeEmbed id={id} /> : <HostedVideo url={url} />}</View>
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#000',
    borderRadius: 16,
    overflow: 'hidden',
  },
})
