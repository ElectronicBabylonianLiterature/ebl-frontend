import React from 'react'
import { render, RenderResult } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { helmetContext } from 'router/head'
import SessionContext from 'auth/SessionContext'
import MemorySession from 'auth/Session'
import WordDisplay from 'dictionary/ui/display/WordDisplay'
import WordService from 'dictionary/application/WordService'
import TextService from 'corpus/application/TextService'
import SignService from 'signs/application/SignService'
import FragmentService from 'fragmentarium/application/FragmentService'
import Word from 'dictionary/domain/Word'
import { DictionaryContext } from 'dictionary/ui/dictionary-context'

export interface WordDisplayServices {
  readonly wordService: jest.Mocked<WordService>
  readonly textService: jest.Mocked<TextService>
  readonly signService: jest.Mocked<SignService>
  readonly fragmentService: jest.Mocked<FragmentService>
}

export function stubWordDisplayServices(
  {
    wordService,
    textService,
    signService,
    fragmentService,
  }: WordDisplayServices,
  word: Word,
): void {
  wordService.find.mockResolvedValue(word)
  wordService.findAll.mockResolvedValue([])
  signService.search.mockResolvedValue([])
  fragmentService.query.mockResolvedValue({ items: [], matchCountTotal: 0 })
  textService.query.mockResolvedValue({ items: [], matchCountTotal: 0 })
  textService.searchLemma.mockResolvedValue([])
}

export function renderWordDisplay(
  services: WordDisplayServices,
  wordId: string,
  path = `/dictionary/${wordId}`,
): RenderResult {
  return render(
    <HelmetProvider context={helmetContext}>
      <MemoryRouter initialEntries={[path]}>
        <SessionContext.Provider value={new MemorySession(['read:words'])}>
          <DictionaryContext.Provider value={services.wordService}>
            <WordDisplay
              textService={services.textService}
              wordService={services.wordService}
              fragmentService={services.fragmentService}
              signService={services.signService}
              wordId={wordId}
            />
          </DictionaryContext.Provider>
        </SessionContext.Provider>
      </MemoryRouter>
    </HelmetProvider>,
  )
}
