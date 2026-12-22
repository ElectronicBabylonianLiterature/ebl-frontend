import React, { useMemo } from 'react'
import { SumerianWord } from 'sumerian-dictionary/domain/SumerianWord'
import { aliasRelationLabels } from 'sumerian-dictionary/domain/sumerianDictionaryLabels'
import {
  formatCount,
  sortEpsd2FormsByCount,
} from 'sumerian-dictionary/domain/sumerianWordHelpers'
import SumerianCuneiform from 'sumerian-dictionary/ui/SumerianCuneiform'
import {
  ExplanationArea,
  useExplanationDisclosure,
} from 'sumerian-dictionary/ui/SumerianExplanation'
import { CitationFormText } from 'sumerian-dictionary/ui/SumerianCitationForm'
import {
  SectionNote,
  ShowAllToggle,
  useShowAll,
} from 'sumerian-dictionary/ui/SumerianWordParts'

const aliasesShown = 24
const epsd2FormsShown = 10

export function RedirectedForms({ word }: { word: SumerianWord }): JSX.Element {
  const { shown, hiddenCount, expanded, toggle } = useShowAll(
    word.aliases,
    aliasesShown,
  )
  return (
    <>
      <ul className="SumerianDictionary__links">
        {shown.map((alias, index) => (
          <li key={index} className="SumerianDictionary__pill">
            <span className="SumerianDictionary__translit">{alias.form}</span>
            {alias.uncertain && <small>(?)</small>}
            <span className="SumerianDictionary__relation">
              {aliasRelationLabels[alias.relation]}{' '}
              <CitationFormText citationForm={word.citationForm} />
            </span>
            {alias.meanings.length > 0 && (
              <small>«{alias.meanings.join('», «')}»</small>
            )}
          </li>
        ))}
      </ul>
      {hiddenCount > 0 && (
        <ShowAllToggle
          expanded={expanded}
          total={word.aliases.length}
          noun="forms"
          collapsedLabel={`Show the first ${aliasesShown} only`}
          onToggle={toggle}
        />
      )}
      <SectionNote>
        Lines Attinger prints on their own to send a form to this entry.
      </SectionNote>
    </>
  )
}

export function formatShare(count: number, percent: number): string {
  return count > 0 && percent === 0 ? '<0.1 %' : `${percent} %`
}

function AttestedCuneiformCell({
  word,
  spelling,
}: {
  word: SumerianWord
  spelling: string
}): JSX.Element {
  const disclosure = useExplanationDisclosure()
  return (
    <td>
      <ExplanationArea disclosure={disclosure}>
        <SumerianCuneiform
          renderings={word.renderings}
          query={{ source: 'epsd2', kind: 'form', spelling }}
          disclosure={disclosure}
        />
      </ExplanationArea>
    </td>
  )
}

export function AttestedSpellings({
  word,
}: {
  word: SumerianWord
}): JSX.Element {
  const forms = useMemo(
    () => sortEpsd2FormsByCount(word.epsd2Forms),
    [word.epsd2Forms],
  )
  const largestShare = Math.max(0, ...forms.map((form) => form.percent)) || 1
  const { shown, hiddenCount, expanded, toggle } = useShowAll(
    forms,
    epsd2FormsShown,
  )
  return (
    <>
      <table className="SumerianDictionary__forms SumerianDictionary__forms--attested">
        <thead>
          <tr>
            <th>Cuneiform</th>
            <th>Spelling</th>
            <th>Instances</th>
            <th>Share</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((form) => (
            <tr key={form.spelling}>
              <AttestedCuneiformCell word={word} spelling={form.spelling} />
              <td className="SumerianDictionary__translit">{form.spelling}</td>
              <td className="SumerianDictionary__count">
                {formatCount(form.count)}
              </td>
              <td className="SumerianDictionary__share">
                <span className="SumerianDictionary__percent">
                  {formatShare(form.count, form.percent)}
                </span>
                <div className="SumerianDictionary__bar" aria-hidden="true">
                  <span
                    style={{ width: `${(form.percent / largestShare) * 100}%` }}
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <SectionNote>Bars are scaled to the most frequent spelling.</SectionNote>
      {hiddenCount > 0 && (
        <ShowAllToggle
          expanded={expanded}
          total={forms.length}
          noun="spellings"
          collapsedLabel={`Show the ${epsd2FormsShown} most frequent only`}
          onToggle={toggle}
        />
      )}
    </>
  )
}
