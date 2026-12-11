import React from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom'
import FosseyDisplay, {
  fosseySummary,
  groupFossey,
} from 'signs/ui/display/SignFossey'
import { Fossey } from 'signs/domain/Sign'
import {
  installMockResizeObserver,
  resizeObservedElements,
  uninstallMockResizeObserver,
} from 'test-support/resizeObserverMock'

const image =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 10"><path d="M0 0h20v10H0z"/></svg>'

function fossey(number: number, overrides: Partial<Fossey> = {}): Fossey {
  return {
    page: 778,
    number,
    reference: '',
    museumNumber: null,
    sign: '',
    ...overrides,
  }
}

function PageNavigation(): JSX.Element {
  const navigate = useNavigate()
  const location = useLocation()
  return (
    <>
      <button
        onClick={(): void => {
          void navigate({ hash: 'meszl' })
        }}
      >
        MesZL
      </button>
      <button
        onClick={(): void => {
          void navigate(-1)
        }}
      >
        Back
      </button>
      <button
        onClick={(): void => {
          void navigate(
            { hash: location.hash },
            { replace: true, state: { tab: 'kap2' } },
          )
        }}
      >
        Update state
      </button>
    </>
  )
}

function renderFosseyWithNavigation(fosseys: readonly Fossey[]): void {
  render(
    <MemoryRouter>
      <PageNavigation />
      <FosseyDisplay fosseys={fosseys} />
    </MemoryRouter>,
  )
}

function renderFossey(fosseys: readonly Fossey[]): void {
  render(
    <MemoryRouter>
      <FosseyDisplay fosseys={fosseys} />
    </MemoryRouter>,
  )
}

test('groupFossey keeps images and merges the other numbers into ranges', () => {
  const withImage = fossey(5, { sign: image })
  expect(
    groupFossey([fossey(3), withImage, fossey(1), fossey(2), fossey(7)]),
  ).toEqual({
    withImages: [withImage],
    ranges: [
      { first: 1, last: 3 },
      { first: 7, last: 7 },
    ],
  })
})

test('groupFossey keeps cf. numbers out of the ranges of the other numbers', () => {
  expect(
    groupFossey([
      fossey(1),
      fossey(2, { isCf: true }),
      fossey(3),
      fossey(4, { isCf: true }),
      fossey(5, { isCf: true }),
    ]),
  ).toEqual({
    withImages: [],
    ranges: [
      { first: 1, last: 1 },
      { first: 3, last: 3 },
      { first: 2, last: 2, isCf: true },
      { first: 4, last: 4, isCf: true },
      { first: 5, last: 5, isCf: true },
    ],
  })
})

test('groupFossey keeps the suffixes of cf. numbers apart', () => {
  expect(
    groupFossey([
      fossey(123, { isCf: true, suffix: 'a' }),
      fossey(123, { isCf: true, suffix: 'b' }),
      fossey(123, { isCf: true, suffix: 'b' }),
    ]).ranges,
  ).toEqual([
    { first: 123, last: 123, isCf: true, suffix: 'a' },
    { first: 123, last: 123, isCf: true, suffix: 'b' },
  ])
})

test('shows cf. numbers with their suffixes', () => {
  renderFossey([
    fossey(123, { isCf: true, suffix: 'a' }),
    fossey(123, { isCf: true, suffix: 'b' }),
  ])
  expect(screen.getByText('cf. 123a')).toBeInTheDocument()
  expect(screen.getByText('cf. 123b')).toBeInTheDocument()
})

test('shows cf. numbers as cf.', () => {
  renderFossey([
    fossey(10),
    fossey(11, { isCf: true }),
    fossey(12),
    fossey(13, { isCf: true, sign: image }),
  ])
  expect(screen.getByText('10')).toBeInTheDocument()
  expect(screen.getByText('12')).toBeInTheDocument()
  expect(screen.getByText('cf. 11')).toBeInTheDocument()
  expect(screen.queryByText('10 – 12')).not.toBeInTheDocument()
  expect(screen.getByText('cf. 13')).toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'Fossey cf. 13' })).toBeInTheDocument()
})

test('ignores the fields the API no longer uses', () => {
  renderFossey([
    {
      ...fossey(20, { sign: image }),
      cdliNumber: 'P123456',
      externalProject: 'dcclt',
      notes: 'Notiz',
      transliteration: 'me-luḫ-ḫa',
      newEdition: 'Paulus AOAT 50, 981',
      secondaryLiterature: 'NABU 1997/1',
    } as Fossey,
  ])
  expect(screen.getByText('20')).toBeInTheDocument()
  expect(screen.queryByText('P123456')).not.toBeInTheDocument()
  expect(screen.queryByText('dcclt')).not.toBeInTheDocument()
  expect(screen.queryByText('Notiz')).not.toBeInTheDocument()
})

test.each([
  [111, 0, '111 numbers · no sign images available'],
  [1, 0, '1 number · no sign images available'],
  [35, 35, '35 forms, all with sign images'],
  [
    10,
    4,
    '10 numbers · 4 with sign images; the others are grouped into ranges below',
  ],
])('fosseySummary(%i, %i)', (total, withImages, expected) => {
  expect(fosseySummary(total, withImages)).toEqual(expected)
})

test('shows numbers without images as ranges', () => {
  renderFossey([fossey(24351), fossey(24352), fossey(24400)])
  expect(screen.getByText('24351 – 24352')).toBeInTheDocument()
  expect(screen.getByText('24400')).toBeInTheDocument()
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
})

test('shows a card with the details of a form with an image', () => {
  renderFossey([
    fossey(25721, {
      sign: image,
      reference: 'Dungi: CT, III, 8, XIII, 33.',
      museumNumber: { prefix: 'BM', number: '18343', suffix: '' },
      king: { orderGlobal: 13 },
    }),
  ])
  expect(screen.getByRole('img', { name: 'Fossey 25721' })).toHaveAttribute(
    'src',
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(image)}`,
  )
  expect(screen.getByText('p. 778')).toBeInTheDocument()
  expect(screen.getByText('Dungi: CT, III, 8, XIII, 33.')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'BM.18343' })).toHaveAttribute(
    'href',
    '/library/BM.18343',
  )
  expect(screen.getByText('(Šulgi, 2092–2045 BCE)')).toBeInTheDocument()
})

describe('with more than three rows of cards', () => {
  const realGetComputedStyle = window.getComputedStyle.bind(window)
  let columns = '200px 200px'

  beforeEach(() => {
    columns = '200px 200px'
    jest
      .spyOn(window, 'getComputedStyle')
      .mockImplementation((element: Element) => {
        const style = realGetComputedStyle(element)
        return element.classList.contains('SignPage__fossey-cards')
          ? new Proxy(style, {
              get: (target, key) =>
                key === 'gridTemplateColumns'
                  ? columns
                  : Reflect.get(target, key),
            })
          : style
      })
  })

  afterEach(() => {
    jest.restoreAllMocks()
    uninstallMockResizeObserver()
  })

  const nineCards = (): readonly Fossey[] =>
    Array.from({ length: 9 }, (_, index) =>
      fossey(100 + index, { sign: image }),
    )

  test('shows three rows and a Show more button', async () => {
    renderFossey(nineCards())
    expect(screen.getAllByRole('img')).toHaveLength(6)
    expect(screen.getAllByRole('img', { hidden: true })).toHaveLength(6)

    await userEvent.click(
      screen.getByRole('button', { name: 'Show more (3 more)' }),
    )

    expect(screen.getAllByRole('img')).toHaveLength(9)
    await userEvent.click(screen.getByRole('button', { name: 'Show less' }))
    expect(screen.getAllByRole('img')).toHaveLength(6)
  })

  test('has no button when everything fits', () => {
    renderFossey(nineCards().slice(0, 6))
    expect(screen.getAllByRole('img')).toHaveLength(6)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  test('shows more cards again when the grid gets wider', () => {
    installMockResizeObserver()
    columns = '200px'
    renderFossey(nineCards())
    expect(screen.getAllByRole('img')).toHaveLength(3)

    columns = '200px 200px 200px'
    resizeObservedElements()

    expect(screen.getAllByRole('img')).toHaveLength(9)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  test('shows every card when the grid has no columns', () => {
    columns = 'none'
    renderFossey(nineCards())
    expect(screen.getAllByRole('img')).toHaveLength(9)
  })

  const cardsWithKings = (): readonly Fossey[] =>
    nineCards().map((card, index) =>
      index === 0
        ? card
        : { ...card, king: { orderGlobal: index < 7 ? 1 : 87 } },
    )

  const cardOf = (label: string): HTMLElement | undefined =>
    screen
      .getAllByRole('listitem')
      .find((item) => within(item).queryByText(label))

  test('lists the dynasties with the number of their forms', () => {
    renderFossey(cardsWithKings())
    const links = screen.getByRole('navigation', {
      name: 'Fossey forms by dynasty',
    })
    expect(
      within(links)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual([
      'Dynasty of Akkad (6)',
      'Kassite Dynasty (2)',
      'No king given (1)',
    ])
  })

  test('names the dynasty on its first form', () => {
    renderFossey(cardsWithKings())
    expect(
      within(cardOf('101') as HTMLElement).getByText('Dynasty of Akkad'),
    ).toBeVisible()
    expect(
      within(cardOf('102') as HTMLElement).queryByText('Dynasty of Akkad'),
    ).not.toBeInTheDocument()
  })

  test('jumps to the first form of a dynasty, showing hidden cards', async () => {
    renderFossey(cardsWithKings())
    expect(screen.getAllByRole('img')).toHaveLength(6)

    await userEvent.click(
      screen.getByRole('link', { name: 'Kassite Dynasty (2)' }),
    )

    expect(screen.getAllByRole('img')).toHaveLength(9)
    const first = cardOf('107')
    expect(first).toHaveAttribute('id', 'fossey-kassite-dynasty')
    expect(first).toHaveFocus()
    expect(
      within(first as HTMLElement).getByText('Kassite Dynasty'),
    ).toBeVisible()
  })

  test('lets Show less collapse the cards after a jump', async () => {
    renderFossey(cardsWithKings())
    await userEvent.click(
      screen.getByRole('link', { name: 'Kassite Dynasty (2)' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Show less' }))
    expect(screen.getAllByRole('img')).toHaveLength(6)
  })

  test('does not repeat a jump when the cards change', async () => {
    renderFossey(cardsWithKings())
    await userEvent.click(
      screen.getByRole('link', { name: 'Dynasty of Akkad (6)' }),
    )
    expect(cardOf('101')).toHaveFocus()

    const showMore = screen.getByRole('button', { name: 'Show more (3 more)' })
    await userEvent.click(showMore)
    expect(screen.getByRole('button', { name: 'Show less' })).toHaveFocus()
  })

  test('jumps again when Back returns to a dynasty', async () => {
    renderFosseyWithNavigation(cardsWithKings())
    await userEvent.click(
      screen.getByRole('link', { name: 'Kassite Dynasty (2)' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Show less' }))
    await userEvent.click(screen.getByRole('button', { name: 'MesZL' }))
    await userEvent.click(screen.getByRole('button', { name: 'Back' }))

    expect(screen.getAllByRole('img')).toHaveLength(9)
    expect(cardOf('107')).toHaveFocus()
  })

  test('does not jump when only the state of the page changes', async () => {
    renderFosseyWithNavigation(cardsWithKings())
    await userEvent.click(
      screen.getByRole('link', { name: 'Kassite Dynasty (2)' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Show less' }))
    await userEvent.click(screen.getByRole('button', { name: 'Update state' }))

    expect(screen.getAllByRole('img')).toHaveLength(6)
  })

  test('jumps again when the same link is clicked again', async () => {
    renderFossey(cardsWithKings())
    const link = screen.getByRole('link', { name: 'Dynasty of Akkad (6)' })
    await userEvent.click(link)
    link.focus()
    await userEvent.click(link)
    expect(cardOf('101')).toHaveFocus()
  })
})

test('has no dynasty links when all forms are of one dynasty', () => {
  renderFossey([
    fossey(1, { sign: image, king: { orderGlobal: 1 } }),
    fossey(2, { sign: image, king: { orderGlobal: 1 } }),
  ])
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
})
