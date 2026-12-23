import React from 'react'
import { MemoryRouter } from 'react-router'
import { matchPath } from 'react-router-dom'
import { render, Matcher, screen } from '@testing-library/react'
import _ from 'lodash'
import { act } from 'react'
import SessionContext from 'auth/SessionContext'
import { submitForm } from 'test-support/utils'
import BibliographyEditor from 'bibliography/ui/BibliographyEditor'
import type BibliographyService from 'bibliography/application/BibliographyService'
import BibliographyEntry, {
  template,
} from 'bibliography/domain/BibliographyEntry'
import { bibliographyEntryFactory } from 'test-support/bibliography-fixtures'

const errorMessage = 'error'
const createWaitFor = /family name/
const resultId = 'RN1000'
let result: BibliographyEntry
let bibliographyService: jest.Mocked<
  Pick<BibliographyService, 'find' | 'create' | 'update'>
>
let session

function TestMemoryRouter({ children }: React.PropsWithChildren): JSX.Element {
  return <MemoryRouter>{children}</MemoryRouter>
}

beforeEach(async () => {
  result = bibliographyEntryFactory.build({}, { transient: { id: resultId } })
  session = {
    isAllowedToReadBibliography: _.stubTrue(),
    isAllowedToWriteBibliography: jest.fn(),
  }
  bibliographyService = {
    find: jest.fn(),
    update: jest.fn(),
    create: jest.fn(),
  }
})

describe('Editing', () => {
  beforeEach(() => {
    bibliographyService.find.mockReturnValueOnce(Promise.resolve(result))
  })

  test('Queries the entry from API', async () => {
    await renderWithRouter(true, false, resultId)
    expect(bibliographyService.find).toHaveBeenCalledWith('id', 'interactive')
  })

  test('Displays result on successful query', async () => {
    const { container } = await renderWithRouter(true, false, resultId)
    expectTextContentToContainCslJson(container, result)
  })

  test('Posts on submit', async () => {
    bibliographyService.update.mockResolvedValueOnce(result)
    const { container } = await renderWithRouter(true, false, resultId)
    await submitForm(container)
    expect(bibliographyService.update).toHaveBeenCalledWith(result)
    expect(bibliographyService.find).toHaveBeenCalledTimes(1)
  })

  test('Displays View button', async () => {
    await renderWithRouter(true, false, resultId)
    expect(screen.getByText('View')).toBeInTheDocument()
  })

  test('View button redirects to view page', async () => {
    await renderWithRouter(true, false, resultId)
    await act(async () => {
      screen.getByText('View').click()
      await Promise.resolve()
    })
  })

  commonTests(false, resultId)
})

describe('Creating', () => {
  test('Displays template', async () => {
    const { container } = await renderWithRouter(true, true, createWaitFor)
    expectTextContentToContainCslJson(container, template)
  })

  test('Puts on submit', async () => {
    bibliographyService.create.mockResolvedValueOnce(template)
    const { container } = await renderWithRouter(true, true, createWaitFor)
    await submitForm(container)
    expect(bibliographyService.create).toHaveBeenCalledWith(template)
    expect(bibliographyService.find).not.toHaveBeenCalled()
  })

  test('Does not display View button', async () => {
    await renderWithRouter(true, true, createWaitFor)
    expect(screen.queryByText('View')).not.toBeInTheDocument()
  })

  commonTests(true, createWaitFor)
})

function expectTextContentToContainCslJson(
  container: HTMLElement,
  entry: BibliographyEntry,
) {
  expect(container).toHaveTextContent(
    JSON.stringify(entry.toCslData(), null, 1).replace(/\s+/g, ' '),
  )
}

function commonTests(create, waitFor): void {
  test('Displays error message on failed submit', async () => {
    bibliographyService.update.mockImplementationOnce(() =>
      Promise.reject(new Error(errorMessage)),
    )
    bibliographyService.create.mockImplementationOnce(() =>
      Promise.reject(new Error(errorMessage)),
    )
    const { container } = await renderWithRouter(true, create, waitFor)
    await submitForm(container)
    await screen.findByText(errorMessage)
  })

  test('Ignores the update result after unmount', async () => {
    let resolveUpdate: () => void = _.noop
    const pending = new Promise<BibliographyEntry>((resolve) => {
      resolveUpdate = () => resolve(result)
    })
    bibliographyService.update.mockReturnValueOnce(pending)
    bibliographyService.create.mockReturnValueOnce(pending)
    const { unmount, container } = await renderWithRouter(true, create, waitFor)
    await submitForm(container)
    unmount()
    await expect(
      (async () => {
        resolveUpdate()
        await Promise.resolve()
      })(),
    ).resolves.toBeUndefined()
  })

  test('Ignores an update failure after unmount', async () => {
    let rejectUpdate: (error: Error) => void = _.noop
    const pending = new Promise<BibliographyEntry>((resolve, reject) => {
      rejectUpdate = reject
    })
    bibliographyService.update.mockReturnValueOnce(pending)
    bibliographyService.create.mockReturnValueOnce(pending)
    const { unmount, container } = await renderWithRouter(true, create, waitFor)
    await submitForm(container)
    unmount()
    rejectUpdate(new Error(errorMessage))
    await expect(pending).rejects.toThrow(errorMessage)
    expect(screen.queryByText(errorMessage)).not.toBeInTheDocument()
  })

  test('Saving is disabled when not allowed to write:bibliography', async () => {
    await renderWithRouter(false, create, waitFor)
    expect(screen.getByText('Save')).toBeDisabled()
  })
}

async function renderWithRouter(
  isAllowedTo = true,
  create = false,
  waitFor: Matcher,
) {
  const matchedPath = create
    ? { params: { id: '' } }
    : matchPath('/bibliography/:id/edit', '/bibliography/id/edit')
  if (!matchedPath) throw new Error('Path did not match')

  session.isAllowedToWriteBibliography.mockReturnValue(isAllowedTo)

  const view = render(
    <TestMemoryRouter>
      <SessionContext.Provider value={session}>
        <BibliographyEditor
          match={{ params: { id: matchedPath.params.id ?? '' } }}
          bibliographyService={bibliographyService}
          create={create}
        />
      </SessionContext.Provider>
    </TestMemoryRouter>,
  )
  await screen.findAllByText(waitFor)
  return view
}
