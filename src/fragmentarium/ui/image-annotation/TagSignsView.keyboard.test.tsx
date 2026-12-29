import React from 'react'
import {
  createEvent,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthenticationContext } from 'auth/Auth'
import MemorySession, { renewingSession, Session } from 'auth/Session'
import SessionContext from 'auth/SessionContext'
import FragmentService from 'fragmentarium/application/FragmentService'
import Annotation from 'fragmentarium/domain/annotation'
import TagSignsView from 'fragmentarium/ui/image-annotation/TagSignsView'
import {
  driverAuthentication,
  getServices,
} from 'test-support/appDriverHelpers'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import { annotations } from 'test-support/test-annotation'
import { Text } from 'transliteration/domain/text'

const writer = new MemorySession(['read:fragments', 'annotate:fragments'])
const changeKey = { key: 'y', code: 'KeyY', keyCode: 89 }
const deleteKey = { key: 'Delete', code: 'Delete' }
const escapeKey = { key: 'Escape', code: 'Escape', keyCode: 27 }

async function openAnnotator(initialSession = writer): Promise<{
  target: HTMLElement
  pause: () => void
  resume: () => void
  resolve: (session: Session) => void
  find: jest.SpiedFunction<FragmentService['find']>
  updateAnnotations: jest.SpiedFunction<FragmentService['updateAnnotations']>
}> {
  const { signService, fragmentService } = getServices()
  const fragment = fragmentFactory.build({
    number: 'K.1',
    text: new Text({ lines: [] }),
  })
  const annotation = new Annotation(
    { type: 'RECTANGLE', x: 40, y: 40, width: 20, height: 20 },
    annotations[0].data,
  )
  const find = jest.spyOn(fragmentService, 'find').mockResolvedValue(fragment)
  jest.spyOn(fragmentService, 'findPhoto').mockResolvedValue(new Blob())
  jest.spyOn(fragmentService, 'findAnnotations').mockResolvedValue([annotation])
  jest.spyOn(signService, 'associateSigns').mockResolvedValue([])
  const updateAnnotations = jest
    .spyOn(fragmentService, 'updateAnnotations')
    .mockResolvedValue([])

  let session: Session = initialSession
  const auth = driverAuthentication(() => session)
  const page = (): JSX.Element => (
    <MemoryRouter>
      <AuthenticationContext.Provider value={auth}>
        <SessionContext.Provider value={session}>
          <input
            aria-label="Search"
            defaultValue="K.1"
            onKeyDown={(event) => {
              if (event.key === 'Escape') event.currentTarget.value = ''
            }}
          />
          <TagSignsView
            number={fragment.number}
            signService={signService}
            fragmentService={fragmentService}
          />
        </SessionContext.Provider>
      </AuthenticationContext.Provider>
    </MemoryRouter>
  )
  const { rerender } = render(page())
  const target = await screen.findByTestId('annotation__target')
  const resolve = (nextSession: Session): void => {
    session = nextSession
    rerender(page())
  }
  return {
    target,
    find,
    resolve,
    updateAnnotations,
    pause: (): void => {
      resolve(renewingSession)
      expect(screen.getByText(/Sign editing is paused/)).toBeVisible()
      expect(target).not.toBeVisible()
    },
    resume: (): void => {
      resolve(initialSession)
      expect(screen.getByTestId('annotation__target')).toBe(target)
      expect(target).toBeVisible()
    },
  }
}

test('rechecks the fragment after renewal removes collection access', async () => {
  const restrictedWriter = new MemorySession([
    'read:fragments',
    'annotate:fragments',
    'read:CAIC-fragments',
  ])
  const { target, find, pause, resolve } = await openAnnotator(restrictedWriter)
  pause()
  expect(find).toHaveBeenCalledTimes(1)
  find.mockRejectedValueOnce(new Error('Fragment unavailable'))
  resolve(writer)

  expect(target).not.toBeInTheDocument()
  expect(await screen.findByText('Fragment unavailable')).toBeVisible()
  expect(find).toHaveBeenCalledTimes(2)
  expect(screen.queryByTestId('annotation__target')).not.toBeInTheDocument()
})

function pressDelete(target: HTMLElement = document.body): boolean {
  const allowed = fireEvent.keyDown(target, deleteKey)
  fireEvent.keyUp(target, deleteKey)
  return allowed
}

function enterChangeMode(target: HTMLElement): void {
  fireEvent.keyDown(target, changeKey)
  fireEvent.click(target)
  fireEvent.keyUp(target, changeKey)
  expect(screen.getByText('Mode: change existing')).toBeVisible()
}

function hoverAnnotation(target: HTMLElement): HTMLElement {
  fireEvent.click(screen.getByRole('button', { name: 'Show Card' }))
  jest.spyOn(target, 'getBoundingClientRect').mockReturnValue({
    ...target.getBoundingClientRect(),
    x: 0,
    y: 0,
    width: 100,
    height: 100,
  })
  fireEvent.mouseMove(target, { clientX: 50, clientY: 50 })
  const remove = screen.getByRole('button', { name: 'Delete' })
  expect(remove).toBeEnabled()
  return remove
}

test('a hovered annotation cannot be deleted until renewal completes', async () => {
  const { target, pause, resume, updateAnnotations } = await openAnnotator()
  const remove = hoverAnnotation(target)

  pause()
  expect(remove).toBeDisabled()
  pressDelete()
  resume()
  expect(remove).toBeEnabled()
  expect(screen.getByTestId('annotation__box')).toBeVisible()
  expect(updateAnnotations).not.toHaveBeenCalled()

  pressDelete()
  await waitFor(() => expect(updateAnnotations).toHaveBeenCalledWith('K.1', []))
  expect(updateAnnotations).toHaveBeenCalledTimes(1)
  expect(screen.queryByTestId('annotation__box')).not.toBeInTheDocument()
})

test('Delete in a focused search field leaves the hovered annotation intact', async () => {
  const { target, updateAnnotations } = await openAnnotator()
  hoverAnnotation(target)
  const search = screen.getByRole('textbox', { name: 'Search' })
  search.focus()
  expect(search).toHaveFocus()
  const allowed = pressDelete(search)
  expect(allowed).toBe(true)
  pressDelete(document.body)

  expect(search).toHaveFocus()
  expect(screen.getByTestId('annotation__box')).toBeVisible()
  expect(updateAnnotations).not.toHaveBeenCalled()
})

test('resuming ignores a held Delete key and a canceled Delete', async () => {
  const { target, pause, resume, updateAnnotations } = await openAnnotator()
  const remove = hoverAnnotation(target)
  pause()
  fireEvent.keyDown(document.body, deleteKey)
  resume()
  expect(remove).toBeEnabled()
  fireEvent.keyDown(document.body, { ...deleteKey, repeat: true })
  fireEvent.keyUp(document.body, deleteKey)
  expect(screen.getByTestId('annotation__box')).toBeVisible()

  const canceled = createEvent.keyDown(document.body, deleteKey)
  canceled.preventDefault()
  expect(canceled.defaultPrevented).toBe(true)
  fireEvent(document.body, canceled)
  fireEvent.keyUp(document.body, deleteKey)

  expect(screen.getByTestId('annotation__box')).toBeVisible()
  expect(updateAnnotations).not.toHaveBeenCalled()
})

test('renewal clears a held y and ignores new y presses while paused', async () => {
  const { target, pause, resume } = await openAnnotator()
  fireEvent.keyDown(target, changeKey)
  pause()
  fireEvent.keyUp(document.body, changeKey)
  fireEvent.keyDown(document.body, changeKey)
  resume()
  fireEvent.click(target)
  expect(screen.getByText('Mode: default')).toBeVisible()
  fireEvent.keyUp(target, changeKey)

  enterChangeMode(target)
})

test('Escape in search leaves the editor alone during and after renewal', async () => {
  const { target, pause, resume } = await openAnnotator()
  enterChangeMode(target)

  pause()
  const search = screen.getByRole('textbox', { name: 'Search' })
  expect(search).toHaveValue('K.1')
  fireEvent.keyDown(search, escapeKey)
  expect(search).toHaveValue('')
  resume()
  expect(screen.getByText('Mode: change existing')).toBeVisible()

  fireEvent.keyDown(search, escapeKey)
  expect(screen.getByText('Mode: change existing')).toBeVisible()

  fireEvent.keyDown(target, escapeKey)
  expect(screen.getByText('Mode: default')).toBeVisible()
})
