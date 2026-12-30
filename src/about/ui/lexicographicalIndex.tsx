import React from 'react'
import { MarkdownParagraph } from 'common/ui/Markdown'
import {
  lexicographicalIndexAnchor,
  lexicographicalIndexTitle,
} from 'dictionary/domain/lexicographicalIndex'
import { indexedAuthors } from 'about/ui/indexedAuthors'

export default function AboutLexicographicalIndex(): JSX.Element {
  return (
    <>
      <h3 id={lexicographicalIndexAnchor}>VI. {lexicographicalIndexTitle}</h3>
      <MarkdownParagraph
        text={`Much of what is known about the Akkadian lexicon is scattered over text
        editions, articles, reviews, and footnotes, and is not found in the dictionaries. The
        *${lexicographicalIndexTitle}* collects these discussions and books them under the word
        they concern. As of December 2026 it contains around 166,000 entries from over 8,700
        books and articles, on some 13,000 words. Its notes run to about 4.5 million words, which
        would fill some thirty 500-page volumes.`}
      />
      <MarkdownParagraph
        text="The index aims to show, for each word, where it has been discussed and what was
        said about it: new words and ghost words, new readings, meanings, forms and spellings,
        etymologies, and corrections to the dictionaries. It is selective: it records
        contributions to the lexicon, not every occurrence of a word. It does not replace the
        publications it cites, but is meant to lead the reader to them."
      />
      <MarkdownParagraph
        text="The index is far from complete. As a very rough estimate, Assyriology has produced
        some 150,000 publications in the last two hundred years; the more than 8,700 works
        indexed so far would thus represent only about six percent of them. Plans are in place
        to index the entire literature, and to extend the index beyond Akkadian words to other
        items, such as Sumerian words, realia, and cuneiform signs."
      />
      <MarkdownParagraph
        text="The index is compiled author by author: the works of each scholar are collected as
        completely as possible and read for discussions of Akkadian words. In addition, the
        notes in *N.A.B.U.* (from 1987 onwards), reviews of the Akkadian dictionaries, and a
        number of text editions and monographs have been indexed."
      />
      <MarkdownParagraph
        text="Each entry gives the pages and a short summary in English of what the publication
        says about the word. The summaries are our own wording, not quotations, and report the
        view of the author cited. An entry is booked under the word under which the *AHw* or the
        *CAD* book the passage, even if the author derives it differently. Tablets and literary
        passages are linked to the eBL Library and Corpus whenever they can be identified there.
        When a word has many entries, they are arranged by topic."
      />
      <MarkdownParagraph
        text="The works were read and summarized largely with the help of AI, and the results
        checked against the publications in further readings, also with AI. Doubtful cases and
        the addition of new words to the dictionary are decided by the editors. Errors are
        unavoidable in a collection of this size: please consult the publication before citing
        it. Corrections are welcome."
      />
      <MarkdownParagraph
        text="The works of the following scholars have been indexed so far, as far as they were
        accessible to us. The list is expanded regularly."
      />
      <ul className="about-authors" aria-label="Indexed authors">
        {indexedAuthors.map((author) => (
          <li key={author}>{author}</li>
        ))}
      </ul>
    </>
  )
}
