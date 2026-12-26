import { Text, type TextStyle } from 'react-native'

// Flaticon UIcons (rounded) — https://www.flaticon.com/uicons
// Attribution required by the Flaticon license: "Uicons by Flaticon".
// Codepoints come from @flaticon/flaticon-uicons css/{regular,solid}/rounded.css.
export const iconFonts = {
  'uicons-regular': require('../../assets/fonts/uicons-regular-rounded.ttf'),
  'uicons-solid': require('../../assets/fonts/uicons-solid-rounded.ttf'),
}

const glyphs = {
  home: { regular: '', solid: '' }, // house-blank
  book: { regular: '', solid: '' }, // book-open-cover
  trophy: { regular: '︸', solid: 'ﷰ' }, // trophy-star
  user: { regular: '', solid: '' }, // circle-user
} as const

export type IconName = keyof typeof glyphs

export function Icon({
  name,
  size = 22,
  color,
  solid = false,
  style,
}: {
  name: IconName
  size?: number
  color: string
  solid?: boolean
  style?: TextStyle
}) {
  return (
    <Text
      accessible={false}
      style={[
        { fontFamily: solid ? 'uicons-solid' : 'uicons-regular', fontSize: size, lineHeight: size, color },
        style,
      ]}
    >
      {glyphs[name][solid ? 'solid' : 'regular']}
    </Text>
  )
}
