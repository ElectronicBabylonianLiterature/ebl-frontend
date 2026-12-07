import React from 'react'
import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useNavigate } from 'react-router-dom'
import SignService from 'signs/application/SignService'
import * as entrySectionState from 'common/ui/entry-page/useEntrySectionState'
import { installMockIntersectionObserver } from 'test-support/intersectionObserverMock'
import {
  fullEditor,
  renderSignDisplay,
  setUpSignService,
  signPath,
} from 'signs/ui/display/signDisplay.testSupport'

jest.mock('signs/application/SignService')

const signService = new (SignService as jest.Mock<jest.Mocked<SignService>>)()
const kap2TabName = 'Kap. Ⅱ · Zeichenübersicht'
const kap2WithReferences = `579\t𒊺\t**— ŠE —**
Zu n5 vergleiche n117.`

function BackButton(): JSX.Element {
  const navigate = useNavigate()
  return (
    <button
      type="button"
      onClick={(): void => {
        navigate(-1)
      }}
    >
      Go back
    </button>
  )
}

async function renderPage(path: string = signPath): Promise<void> {
  renderSignDisplay(signService, fullEditor, path, <BackButton />)
  await screen.findByRole('heading', { level: 1, name: 'ŠE' })
}

beforeEach(() => {
  jest.clearAllMocks()
  installMockIntersectionObserver()
  setUpSignService(signService)
  signService.findMesZlKap2.mockResolvedValue([
    { number: '579', text: kap2WithReferences },
  ])
})

afterEach(() => {
  jest.restoreAllMocks()
})

it('restores Kapitel II and focuses the followed citation on Back', async () => {
  await renderPage()
  await userEvent.click(await screen.findByRole('tab', { name: kap2TabName }))
  await userEvent.click(await screen.findByRole('link', { name: 'n117' }))
  expect(screen.getByTestId('location')).toHaveTextContent(
    '/tools/signs?listsName=MZL&listsNumber=117',
  )

  fireEvent.click(screen.getByRole('button', { name: 'Go back' }))

  await screen.findByRole('heading', { level: 1, name: 'ŠE' })
  expect(
    await screen.findByRole('tab', { name: kap2TabName, selected: true }),
  ).toBeVisible()
  expect(await screen.findByRole('link', { name: 'n117' })).toHaveFocus()
})

it('does not take focus from an element the reader has moved to', async () => {
  await renderPage()
  await userEvent.click(await screen.findByRole('tab', { name: kap2TabName }))
  await userEvent.click(await screen.findByRole('link', { name: 'n5' }))
  fireEvent.click(screen.getByRole('button', { name: 'Go back' }))
  const goBack = screen.getByRole('button', { name: 'Go back' })
  goBack.focus()

  expect(await screen.findByRole('link', { name: 'n5' })).toBeVisible()
  await act(async () => undefined)
  expect(goBack).toHaveFocus()
})

it('keeps the section in place when switching chapters', async () => {
  const scrollToSection = jest.spyOn(entrySectionState, 'scrollToSection')
  await renderPage(`${signPath}#sign-meszl`)
  const kap2Tab = await screen.findByRole('tab', { name: kap2TabName })
  const calls = scrollToSection.mock.calls.length

  await userEvent.click(kap2Tab)

  expect(scrollToSection).toHaveBeenCalledTimes(calls)
  expect(kap2Tab).toHaveFocus()
  expect(screen.getByTestId('location')).toHaveTextContent('#sign-meszl')
})

it('restores the citation on Back when the address points to the section', async () => {
  await renderPage(`${signPath}#sign-meszl`)
  await userEvent.click(await screen.findByRole('tab', { name: kap2TabName }))
  await userEvent.click(await screen.findByRole('link', { name: 'n117' }))

  fireEvent.click(screen.getByRole('button', { name: 'Go back' }))

  expect(screen.getByTestId('location')).toHaveTextContent('#sign-meszl')
  const citation = await screen.findByRole('link', { name: 'n117' })
  await waitFor(() => expect(citation).toHaveFocus())
  await act(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  )
  expect(citation).toHaveFocus()
})
