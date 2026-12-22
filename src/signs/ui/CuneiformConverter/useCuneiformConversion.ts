import { useEffect, useState } from 'react'
import AbortableOperation from 'common/utils/AbortableOperation'
import { isCancellation } from 'common/utils/abortError'
import { ApiError, apiFailureMessage } from 'http/ApiClient'
import SignService from 'signs/application/SignService'
import convertAtfLines from 'signs/ui/CuneiformConverter/convertAtfLines'

const invalidInput =
  'Lines with invalid transliteration appear blank in the converted text.'
const conversionFailure = 'Some lines could not be converted. Please try again.'
const emptyResult = { convertedContent: '', notice: '' }

function conversionNotice(error: unknown): string {
  if (error instanceof ApiError && error.status === 422) return invalidInput
  console.error(
    'Query Error:',
    error instanceof ApiError
      ? apiFailureMessage(error.status)
      : 'Conversion failed',
  )
  return conversionFailure
}

export default function useCuneiformConversion(
  signService: SignService,
  content: string,
): {
  convertedContent: string
  notice: string
  convert: () => Promise<void>
} {
  const [operation] = useState(() => new AbortableOperation())
  const [result, setResult] = useState(emptyResult)
  useEffect(() => () => operation.abort(), [operation])

  async function convert(): Promise<void> {
    const signal = operation.start()
    setResult(emptyResult)
    const notices = new Set<string>()
    function reportError(error: unknown): void {
      notices.add(conversionNotice(error))
    }

    let convertedContent = ''
    try {
      convertedContent = await convertAtfLines(
        signService,
        content,
        signal,
        reportError,
      )
    } catch (error) {
      if (isCancellation(error, signal)) return
      reportError(error)
    }
    if (signal.aborted) return
    const notice = [invalidInput, conversionFailure]
      .filter((message) => notices.has(message))
      .join(' ')
    setResult({ convertedContent, notice })
  }

  return { ...result, convert }
}
