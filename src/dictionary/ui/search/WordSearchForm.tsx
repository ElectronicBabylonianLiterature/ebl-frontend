import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Form } from 'react-bootstrap'
import replaceTransliteration from 'fragmentarium/domain/replaceTransliteration'
import WordService from 'dictionary/application/WordService'
import { wordQueryUrl } from 'dictionary/application/wordQueryUrl'
import {
  CompleteWordQuery,
  WordQuery,
  completeWordQuery,
  eblaOption,
  findQueryProblem,
  hasCriteria,
  periodOptions,
  properNounOption,
  searchSources,
  wordClassOptions,
} from 'dictionary/domain/wordQuery'
import SearchForm, { SearchField } from 'common/ui/search-form/SearchForm'
import ReplacingInput from 'common/ui/search-form/ReplacingInput'
import SwitchGroup from 'common/ui/search-form/SwitchGroup'
import NominalPatternSelector from 'dictionary/ui/search/NominalPatternSelector'
import VowelClassSelector from 'dictionary/ui/search/VowelClassSelector'
import {
  meaningHelp,
  periodHelp,
  rootHelp,
  sourceHelp,
  wordHelp,
} from 'dictionary/ui/search/WordSearchHelp'

function replaceDiacritics(text: string): string {
  return replaceTransliteration(text, true, false, false)
}

export default function WordSearchForm({
  query: initialQuery,
  wordService,
}: {
  query: WordQuery
  wordService: WordService
}): JSX.Element {
  const navigate = useNavigate()
  const [query, setQuery] = useState(() => completeWordQuery(initialQuery))
  useEffect(() => setQuery(completeWordQuery(initialQuery)), [initialQuery])

  const update = (change: Partial<CompleteWordQuery>): void =>
    setQuery((current) => ({ ...current, ...change }))
  const problem = findQueryProblem(query)

  return (
    <SearchForm
      label="Search the dictionary"
      disabled={problem !== null || !hasCriteria(query)}
      hint={problem ?? undefined}
      onSubmit={() => navigate(wordQueryUrl(query))}
    >
      <SearchField label="Word" controlId="word" width="third" help={wordHelp}>
        <ReplacingInput
          id="word"
          placeholder="word"
          autoCapitalize="off"
          spellCheck={false}
          value={query.word}
          replace={replaceDiacritics}
          onChange={(word) => update({ word })}
        />
      </SearchField>
      <SearchField
        label="Meaning"
        controlId="meaning"
        width="third"
        help={meaningHelp}
      >
        <Form.Control
          id="meaning"
          type="text"
          placeholder="meaning"
          value={query.meaning}
          onChange={(event) => update({ meaning: event.target.value })}
        />
      </SearchField>
      <SearchField label="Root" controlId="root" width="third" help={rootHelp}>
        <ReplacingInput
          id="root"
          placeholder="root"
          autoCapitalize="off"
          spellCheck={false}
          value={query.root}
          replace={replaceDiacritics}
          onChange={(root) => update({ root })}
        />
      </SearchField>
      <SearchField label="Vowel class" width="half">
        <VowelClassSelector
          selected={query.vowelClass}
          onChange={(vowelClass) => update({ vowelClass })}
        />
      </SearchField>
      <SearchField label="Nominal pattern" width="half">
        <NominalPatternSelector
          pattern={query.pattern}
          ending={query.ending}
          wordService={wordService}
          onChange={update}
        />
      </SearchField>
      <SearchField label="Part of speech">
        <SwitchGroup
          id="pos"
          allLabel="All"
          options={wordClassOptions}
          extraOptions={[properNounOption]}
          selected={query.pos}
          onChange={(pos) => update({ pos })}
        />
      </SearchField>
      <SearchField label="Attested in" help={periodHelp}>
        <SwitchGroup
          id="period"
          allLabel="All periods"
          options={periodOptions}
          extraOptions={[eblaOption]}
          selected={query.period}
          onChange={(period) => update({ period })}
        />
      </SearchField>
      <SearchField label="Dictionary source" help={sourceHelp}>
        <SwitchGroup
          id="source"
          allLabel="All sources"
          options={searchSources}
          selected={query.source}
          onChange={(source) => update({ source })}
        />
      </SearchField>
    </SearchForm>
  )
}
