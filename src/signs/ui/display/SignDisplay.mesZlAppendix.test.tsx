import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SignService from 'signs/application/SignService'
import Sign from 'signs/domain/Sign'
import { installMockIntersectionObserver } from 'test-support/intersectionObserverMock'
import {
  fullEditor,
  kap2,
  kap3,
  renderSignPage,
  setUpSignService,
  sign,
} from 'signs/ui/display/signDisplay.testSupport'

jest.mock('signs/application/SignService')

const signService = new (SignService as jest.Mock<jest.Mocked<SignService>>)()
const kap2TabName = 'Kap. Ⅱ · Zeichenübersicht'
const kap3TabName = 'Kap. Ⅲ · Lautwerte'
const appendixParagraph = {
  number: '2. Anhang p1080 n35104',
  text: '2. Anhang: Weitere bei Fossey vorhandene Zeichen\np1080 n35104) LAK n85.',
}

beforeEach(() => {
  jest.clearAllMocks()
  installMockIntersectionObserver()
  setUpSignService(signService)
})

describe('a sign without a MesZL number', () => {
  const signWithoutMesZl = new Sign({
    ...sign,
    mesZl: '',
    lists: [{ name: 'ABZ', number: '367' }],
  })

  it('shows its paragraphs of the 2. Anhang', async () => {
    setUpSignService(signService, signWithoutMesZl)
    signService.findMesZlAnhang2.mockResolvedValue([appendixParagraph])
    await renderSignPage(signService, fullEditor)
    expect(await screen.findByText(/p1080 n35104\) LAK n85\./)).toBeVisible()
    expect(signService.findMesZlAnhang2).toHaveBeenCalledWith(
      'ŠE',
      expect.any(AbortSignal),
    )
    expect(signService.findMesZlKap2).not.toHaveBeenCalled()
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
  })

  it.each([
    [
      'there are none',
      (): unknown => signService.findMesZlAnhang2.mockResolvedValue([]),
    ],
    [
      'they are loading',
      (): unknown =>
        signService.findMesZlAnhang2.mockReturnValue(
          new Promise(() => undefined),
        ),
    ],
  ])('shows no MesZL section when %s', async (_, mock) => {
    setUpSignService(signService, signWithoutMesZl)
    mock()
    await renderSignPage(signService, fullEditor)
    expect(
      await screen.findByRole('region', { name: 'Logograms' }),
    ).toBeVisible()
    await act(async () => undefined)
    expect(
      screen.queryByRole('region', { name: 'Mesopotamisches Zeichenlexikon' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByText(/Kapitel Ⅱ/)).not.toBeInTheDocument()
  })

  it('keeps keyboard focus when the 2. Anhang turns Kapitel III into tabs', async () => {
    let resolveKap2: (
      entries: { number: string; text: string }[],
    ) => void = () => undefined
    setUpSignService(
      signService,
      new Sign({ ...signWithoutMesZl, mesZl: kap3 }),
    )
    signService.findMesZlAnhang2.mockReturnValue(
      new Promise((resolve) => {
        resolveKap2 = resolve
      }),
    )
    await renderSignPage(signService, fullEditor)
    const reference = await screen.findByRole('link', { name: 'n117' })
    reference.focus()
    expect(reference).toHaveFocus()

    await act(async () => resolveKap2([appendixParagraph]))

    expect(screen.getByRole('tab', { name: kap3TabName })).toHaveFocus()
  })

  it('offers a retry when they cannot be loaded', async () => {
    setUpSignService(signService, signWithoutMesZl)
    signService.findMesZlAnhang2
      .mockRejectedValueOnce(new Error('Server error'))
      .mockResolvedValueOnce([appendixParagraph])
    await renderSignPage(signService, fullEditor)
    expect(
      await screen.findByText(
        'MesZL Kapitel Ⅱ, 2. Anhang could not be loaded.',
      ),
    ).toBeVisible()

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText(/p1080 n35104\) LAK n85\./)).toBeVisible()
    expect(signService.findMesZlAnhang2).toHaveBeenCalledTimes(2)
    expect(screen.getByRole('region', { name: 'MesZL' })).toHaveFocus()
  })

  it('offers a retry for a sign with a MesZL number too', async () => {
    signService.findMesZlKap2
      .mockRejectedValueOnce(new Error('Server error'))
      .mockResolvedValueOnce([{ number: '579', text: kap2 }])
    await renderSignPage(signService, fullEditor)
    await userEvent.click(await screen.findByRole('tab', { name: kap2TabName }))
    await userEvent.click(
      await screen.findByRole('button', { name: 'Try again' }),
    )
    expect(
      await screen.findByText('Erfundene Zeile für den Test.'),
    ).toBeVisible()
    expect(screen.getByRole('tabpanel', { name: kap2TabName })).toHaveFocus()
  })
})

it('shows the 2. Anhang from its own route after the Kapitel II entries', async () => {
  signService.findMesZlAnhang2.mockResolvedValue([appendixParagraph])
  await renderSignPage(signService, fullEditor)
  await userEvent.click(await screen.findByRole('tab', { name: kap2TabName }))
  expect(await screen.findByText('Erfundene Zeile für den Test.')).toBeVisible()
  expect(await screen.findByText(/p1080 n35104\) LAK n85\./)).toBeVisible()
  expect(signService.findMesZlKap2).toHaveBeenCalledTimes(1)
  expect(signService.findMesZlAnhang2).toHaveBeenCalledTimes(1)
})
