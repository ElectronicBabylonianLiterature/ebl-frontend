export function redactTransliteration(text: string): string {
  return text.replace(
    /\/signs\/transliteration\/.*/g,
    '/signs/transliteration/[redacted]',
  )
}

export default function reportingUrl(url: string): string {
  return redactTransliteration(url.split(/[?#]/, 1)[0])
}
