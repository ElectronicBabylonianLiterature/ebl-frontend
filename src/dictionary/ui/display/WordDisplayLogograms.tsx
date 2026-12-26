import React, { useEffect } from 'react'
import { Col, Row } from 'react-bootstrap'
import SignService from 'signs/application/SignService'
import MarkdownAndHtmlToHtml from 'common/utils/MarkdownAndHtmlToHtml'
import withData from 'http/withData'
import Sign from 'signs/domain/Sign'
import { flatten } from 'lodash'
import { LiteratureRedirectBox } from 'common/ui/LiteratureRedirectBox'
import {
  WordEntrySection,
  WordEntrySectionProps,
} from 'dictionary/ui/display/WordEntrySection'

export const logogramsSection: WordEntrySectionProps = {
  id: 'logograms',
  title: 'Logograms',
}

function filterLogogramsData(
  signs: readonly Sign[],
  wordId: string,
): { firstSignName: string; unicode: string; note: string }[] {
  return flatten(
    signs.map((sign) =>
      sign.logograms
        .filter((logogram) => logogram.wordId.includes(wordId))
        .map((logogram) => {
          return {
            firstSignName: sign.name,
            unicode: logogram.unicode,
            note: logogram.schrammLogogramme,
          }
        }),
    ),
  )
}

const SchrammCitation = (
  <LiteratureRedirectBox
    authors="Schramm, W."
    book="Akkadische Logogramme"
    notelink="https://creativecommons.org/licenses/by-nd/3.0/"
    subtitle="Zweite, revidierte Auflage. Göttinger Beiträge zum Alten Orient 5. Göttingen: Universitätsverlag
Göttingen, ²2010"
    note="CC BY-ND 3.0"
    link="https://univerlag.uni-goettingen.de/handle/3/isbn-978-3-941875-65-4"
    icon="pointer__hover my-2 fas fa-external-link-square-alt"
  />
)

function LogogramsDisplay({
  signs,
  wordId,
  onLogogramsFound,
}: {
  signs: readonly Sign[]
  wordId: string
  onLogogramsFound?: () => void
}): JSX.Element {
  const filteredLogograms = filterLogogramsData(signs, wordId)
  const hasLogograms = filteredLogograms.length > 0
  useEffect(() => {
    if (hasLogograms) {
      onLogogramsFound?.()
    }
  }, [hasLogograms, onLogogramsFound])
  if (hasLogograms) {
    return (
      <WordEntrySection {...logogramsSection}>
        {filteredLogograms.map((logogram, index) => (
          <Row className="ml-5" key={`logogram_${index}`}>
            <Col>
              <span className="unicode-large">
                <a
                  href={`/signs/${encodeURIComponent(logogram.firstSignName)}`}
                >
                  {logogram.unicode}
                </a>
              </span>
              &emsp;
              <MarkdownAndHtmlToHtml
                markdownAndHtml={logogram.note}
                container="span"
              />
            </Col>
          </Row>
        ))}
        {SchrammCitation}
      </WordEntrySection>
    )
  } else {
    return <></>
  }
}

export default withData<
  {
    signService: SignService
    wordId: string
    onLogogramsFound?: () => void
  },
  { wordId: string },
  Sign[]
>(
  ({ data: signs, wordId, ...props }) => {
    return <LogogramsDisplay signs={signs} wordId={wordId} {...props} />
  },
  ({ signService, wordId }, signal) => {
    return signService.search({ wordId: decodeURIComponent(wordId) }, signal)
  },
)
