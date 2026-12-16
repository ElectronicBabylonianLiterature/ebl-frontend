import replaceTransliteration from 'fragmentarium/domain/replaceTransliteration'

function parseSubscriptSubIndex(
  value: string,
): { baseValue: string; subIndex: number } | null {
  const subscriptMatch = value.match(/^([^₀-₉]*?)([₀-₉]+)$/)
  if (subscriptMatch === null) return null
  const subIndex = parseInt(
    subscriptMatch[2]
      .split('')
      .map((subscriptChar) => String(subscriptChar.charCodeAt(0) - 0x2080))
      .join(''),
    10,
  )
  return { baseValue: subscriptMatch[1], subIndex }
}

export function parseValue(sign: string): { value: string; subIndex: number } {
  const match = sign.match(/^([^\d]+)(\d*)$/)
  const convertedValue = match
    ? replaceTransliteration(match[1].toLowerCase())
    : ''
  const explicitSubIndex = match && match[2] ? parseInt(match[2], 10) : null
  const subscriptResult = parseSubscriptSubIndex(convertedValue)
  if (subscriptResult !== null) {
    return {
      value: subscriptResult.baseValue,
      subIndex: explicitSubIndex ?? subscriptResult.subIndex,
    }
  }
  return {
    value: convertedValue,
    subIndex: explicitSubIndex ?? 1,
  }
}
