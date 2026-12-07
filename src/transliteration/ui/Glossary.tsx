import React from 'react'
import { Text } from 'transliteration/domain/text'
import withData from 'http/withData'
import WordService from 'dictionary/application/WordService'
import GlossaryLine from 'transliteration/ui/GlossaryLine'
import {
  GlossaryData,
  compareGlossaryEntries,
} from 'transliteration/domain/glossary'

import 'transliteration/ui/Glossary.sass'
import GlossaryFactory from 'transliteration/application/GlossaryFactory'
import _ from 'lodash'

export function Glossary({
  data,
  useRouterLinks = true,
}: {
  data: GlossaryData
  useRouterLinks?: boolean
}): JSX.Element {
  return _.isEmpty(data) ? (
    <></>
  ) : (
    <section>
      <h4>Glossary</h4>
      {[...data].sort(compareGlossaryEntries).map(([lemma, tokensByLemma]) => (
        <GlossaryLine
          key={lemma}
          tokens={tokensByLemma}
          useRouterLinks={useRouterLinks}
        />
      ))}
    </section>
  )
}

export default withData<
  unknown,
  { text: Text; wordService: WordService },
  GlossaryData
>(
  Glossary,
  ({ text, wordService: dictionary }, signal) =>
    new GlossaryFactory(dictionary).createGlossary(text, signal),
  { watch: (props) => [props.text], retry: true },
)
