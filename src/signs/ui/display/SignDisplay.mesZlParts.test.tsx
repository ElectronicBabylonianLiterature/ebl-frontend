import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SignService from 'signs/application/SignService'
import { installMockIntersectionObserver } from 'test-support/intersectionObserverMock'
import {
  fullEditor,
  kap2,
  renderSignPage,
  setUpSignService,
} from 'signs/ui/display/signDisplay.testSupport'

jest.mock('signs/application/SignService')

const signService = new (SignService as jest.Mock<jest.Mocked<SignService>>)()
const kap2TabName = 'Kap. Ⅱ · Zeichenübersicht'
const kap2Entry = { number: '579', text: kap2 }
const appendixParagraph = {
  number: '2. Anhang p1080 n35104',
  text: '2. Anhang: Weitere bei Fossey vorhandene Zeichen\np1080 n35104) LAK n85.',
}
const appendixText = /p1080 n35104\) LAK n85\./

beforeEach(() => {
  jest.clearAllMocks()
  installMockIntersectionObserver()
  setUpSignService(signService)
})

async function openKap2(): Promise<HTMLElement> {
  await renderSignPage(signService, fullEditor)
  await userEvent.click(await screen.findByRole('tab', { name: kap2TabName }))
  return screen.getByRole('tabpanel', { name: kap2TabName })
}

it('shows Kapitel II while the 2. Anhang is still loading', async () => {
  signService.findMesZlAnhang2.mockReturnValue(new Promise(() => undefined))
  const panel = await openKap2()
  expect(
    await within(panel).findByText('Erfundene Zeile für den Test.'),
  ).toBeVisible()
  expect(within(panel).queryByText(/Loading/)).not.toBeInTheDocument()
})

it('keeps Kapitel II when the 2. Anhang fails, with a retry for the Anhang', async () => {
  signService.findMesZlAnhang2
    .mockRejectedValueOnce(new Error('Server error'))
    .mockResolvedValueOnce([appendixParagraph])
  const panel = await openKap2()
  const error = await within(panel).findByRole('alert')
  expect(error).toHaveTextContent(
    'MesZL Kapitel Ⅱ, 2. Anhang could not be loaded.',
  )
  expect(
    await within(panel).findByText('Erfundene Zeile für den Test.'),
  ).toBeVisible()

  await userEvent.click(
    within(error).getByRole('button', { name: 'Try again' }),
  )

  expect(await within(panel).findByText(appendixText)).toBeVisible()
  expect(within(panel).getByText('Erfundene Zeile für den Test.')).toBeVisible()
  expect(signService.findMesZlKap2).toHaveBeenCalledTimes(1)
  expect(signService.findMesZlAnhang2).toHaveBeenCalledTimes(2)
})

it('keeps the 2. Anhang when Kapitel II fails, with a retry for Kapitel II', async () => {
  signService.findMesZlKap2
    .mockRejectedValueOnce(new Error('Server error'))
    .mockResolvedValueOnce([kap2Entry])
  signService.findMesZlAnhang2.mockResolvedValue([appendixParagraph])
  const panel = await openKap2()
  const error = await within(panel).findByRole('alert')
  expect(error).toHaveTextContent('MesZL Kapitel Ⅱ could not be loaded.')
  expect(await within(panel).findByText(appendixText)).toBeVisible()

  await userEvent.click(
    within(error).getByRole('button', { name: 'Try again' }),
  )

  expect(
    await within(panel).findByText('Erfundene Zeile für den Test.'),
  ).toBeVisible()
  expect(within(panel).getByText(appendixText)).toBeVisible()
  expect(within(panel).queryByRole('alert')).not.toBeInTheDocument()
  expect(signService.findMesZlAnhang2).toHaveBeenCalledTimes(1)
})
