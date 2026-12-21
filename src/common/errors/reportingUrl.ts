export default function reportingUrl(url: string): string {
  return url
    .split(/[?#]/, 1)[0]
    .replace(
      /\/signs\/transliteration\/.*/,
      '/signs/transliteration/[redacted]',
    )
}
