import React from 'react'
import { searchSources } from 'dictionary/domain/wordQuery'

const diacriticsHelp = (
  <p>
    To enter diacritics: <code>sz</code> → <code>š</code>, <code>s,</code> →{' '}
    <code>ṣ</code>, <code>t,</code> → <code>ṭ</code>, <code>aa</code> →{' '}
    <code>ā</code>, <code>aaa</code> → <code>â</code>.
  </p>
)

export const wordHelp = (
  <>
    <p>The lemma and other forms of the word, from the beginning.</p>
    <p>
      Diacritics and capitals make no difference: <code>s</code>, <code>S</code>
      , <code>š</code> and <code>ṣ</code> find the same words. For a precise
      search, put the word in quotation marks: <code>&quot;šarru&quot;</code>.
    </p>
    {diacriticsHelp}
    <p>
      Wildcards: <code>?</code> for one character, <code>*</code> for any number
      of characters.
    </p>
  </>
)

export const meaningHelp = (
  <p>
    Whole words in the guide word and in the definitions. <code>king</code> does
    not find “kingship”; <code>king*</code> does.
  </p>
)

export const rootHelp = (
  <>
    <p>
      The verbal root, e.g. <code>prs</code>, <code>&apos;bt</code>,{' '}
      <code>šṭr</code>, <code>mrr</code>.
    </p>
    {diacriticsHelp}
  </>
)

export const periodHelp = (
  <>
    <p>
      Words attested in at least one of the periods switched on. To find the
      words of one period, switch off all the others.
    </p>
    <p>
      Words known only from Ebla are left out unless “Ebla” is on. The periods
      are collected from the dictionaries, the AfO Register and the
      Lexicographical Index.
    </p>
  </>
)

export const sourceHelp = (
  <>
    <p>Words found in at least one of the sources switched on.</p>
    <ul>
      {searchSources.map(({ value, label, title }) => (
        <li key={value}>
          <strong>{label}</strong>: {title}
        </li>
      ))}
    </ul>
  </>
)
