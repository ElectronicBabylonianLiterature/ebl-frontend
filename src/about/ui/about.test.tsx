import React from 'react'
import About, { TabId } from 'about/ui/about'
import '@testing-library/jest-dom'
import MarkupService from 'markup/application/MarkupService'
import { markupDtoSerialized } from 'test-support/markup-fixtures'
import { render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

jest.mock('markup/application/MarkupService')

let mockDate: jest.SpyInstance<string>

beforeAll(() => {
  mockDate = jest
    .spyOn(Date.prototype, 'toLocaleDateString')
    .mockImplementation(() => '1/1/2023')
})

afterAll(() => {
  mockDate.mockRestore()
})

const markupServiceMock = new (MarkupService as jest.Mock<
  jest.Mocked<MarkupService>
>)()

const waitForSpinnersToDisappear = async () => {
  await waitFor(() => {
    expect(screen.queryAllByLabelText('Spinner')).toHaveLength(0)
  })
}

const renderAbout = async (
  initialEntries: string[] = ['/about/project'],
  activeTab: TabId = 'project',
) => {
  render(
    <MemoryRouter initialEntries={initialEntries}>
      <About markupService={markupServiceMock} activeTab={activeTab} />
    </MemoryRouter>,
  )
  await waitForSpinnersToDisappear()
}

describe('About component', () => {
  beforeEach(() => {
    mockDate.mockReturnValue('1/1/2023')
    markupServiceMock.fromString.mockReturnValue(
      Promise.resolve(markupDtoSerialized),
    )
  })

  test('Snapshot', async () => {
    const { container } = render(
      <MemoryRouter>
        <About markupService={markupServiceMock} activeTab="corpus" />
      </MemoryRouter>,
    )
    await waitForSpinnersToDisappear()
    expect(container.outerHTML).toMatchSnapshot()
  })

  test('renders corpus tab content', async () => {
    await renderAbout(['/about/corpus'], 'corpus')
    expect(screen.getByRole('link', { name: 'Corpus' })).toHaveClass('active')
    expect(
      screen.getByRole('heading', { name: /I\. Corpus/i }),
    ).toBeInTheDocument()
  })

  test('renders with default tab content', async () => {
    await renderAbout(['/about/project'], 'project')
    expect(
      screen.getByRole('link', { name: 'eBL Project' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'eBL Project' })).toHaveClass(
      'active',
    )
    expect(screen.getByRole('link', { name: 'eBL Project' })).toHaveTextContent(
      'eBL Project',
    )
  })

  test('formats roles and dates after links', async (): Promise<void> => {
    await renderAbout()

    const staff = screen.getByRole('list', {
      name: "Project's Staff (Cuneiformists)",
    })
    const credit = within(staff).getByText(
      ', Editor (PhD student, until 10.2022)',
    )
    expect(
      within(credit).getByRole('link', { name: 'Tonio Mitto' }),
    ).toBeVisible()
  })

  test('credits current and former developers in separate lists', async () => {
    await renderAbout()

    const developers = within(screen.getByRole('list', { name: 'Developers' }))
    const formerDevelopers = within(
      screen.getByRole('list', { name: 'Former Developers' }),
    )

    expect(
      developers.getByRole('link', { name: 'Farhan Abdulla' }),
    ).toHaveAttribute('href', 'https://github.com/Fabdulla1')
    expect(
      developers.getByRole('link', { name: 'Ilya Khait' }),
    ).toHaveAttribute('href', 'https://github.com/khoidt')

    for (const name of ['Jussi Laasonen', 'Fabian Simonjetz']) {
      expect(formerDevelopers.getByRole('link', { name })).toBeVisible()
      expect(developers.queryByRole('link', { name })).not.toBeInTheDocument()
    }
  })

  test('links collaborators to public profiles and identifies the Heidelberg directory', async () => {
    await renderAbout()

    const collaborators = within(
      screen.getByRole('list', { name: 'External Collaborators' }),
    )
    const academyCredit = collaborators.getByText(
      '(Saxon Academy of Sciences and Humanities in Leipzig)',
    )
    const luis = within(academyCredit).getByRole('link', { name: 'Luis Sáenz' })

    expect(academyCredit).toBeVisible()
    expect(luis).toHaveAttribute(
      'href',
      'https://www.saw-leipzig.de/en/persons/sainzsantosd',
    )
    expect(
      collaborators.getByRole('link', { name: 'Jeremiah Peterson' }),
    ).toHaveAttribute('href', 'https://cdli.earth/authors/832')
    expect(
      collaborators.getByText('Alberto Giannese (British Museum)'),
    ).toBeVisible()
    expect(
      collaborators.queryByRole('link', { name: /Alberto Giannese/ }),
    ).not.toBeInTheDocument()
    expect(
      collaborators.getByRole('link', {
        name: 'Carmen Gütschow (Heidelberg directory)',
      }),
    ).toHaveAttribute(
      'href',
      'https://www.ufgva.uni-heidelberg.de/en/institute-for-pre-and-early-history-and-near-eastern-archaeology/about-us/people',
    )
  })

  test('identifies shared project links and keeps unconfirmed profiles unlinked', async () => {
    await renderAbout()

    const assistants = within(
      screen.getByRole('list', { name: 'Student Assistants' }),
    )

    for (const name of ['Wasim Khatabe', 'Wadieh Zerkly']) {
      expect(assistants.getByText(name)).toBeVisible()
      expect(assistants.queryByRole('link', { name })).not.toBeInTheDocument()
    }
    expect(
      assistants.getByRole('link', {
        name: 'Ekaterine Gogokhia (ORACC project)',
      }),
    ).toHaveAttribute(
      'href',
      'https://oracc.museum.upenn.edu/asbp/RLAsb/project/index.html',
    )
    expect(
      assistants.getByText('Alexander Kudriavtcev (until 2021)'),
    ).toBeVisible()
    expect(
      assistants.queryByRole('link', { name: /Alexander Kudriavtcev/ }),
    ).not.toBeInTheDocument()
  })

  test('updates tab when activeTab prop changes', async () => {
    const view = render(
      <MemoryRouter>
        <About markupService={markupServiceMock} activeTab="project" />
      </MemoryRouter>,
    )
    await waitForSpinnersToDisappear()

    expect(screen.getByRole('link', { name: 'eBL Project' })).toHaveClass(
      'active',
    )

    view.rerender(
      <MemoryRouter>
        <About markupService={markupServiceMock} activeTab="signs" />
      </MemoryRouter>,
    )
    await waitForSpinnersToDisappear()

    expect(screen.getByRole('link', { name: 'Signs' })).toHaveClass('active')
  })

  test('renders all tabs', async () => {
    await renderAbout()
    const sidebarNavigation = screen.getByRole('navigation', {
      name: 'About sections',
    })

    const expectedTabs = [
      'eBL Project',
      'Library',
      'Corpus',
      'Signs',
      'Akkadian Dictionary',
      'Bibliography',
      'News',
      'Archaeology',
    ]

    expectedTabs.forEach((tabText) => {
      expect(
        within(sidebarNavigation).getByRole('link', { name: tabText }),
      ).toBeInTheDocument()
    })
  })

  test('describes the digitized Fossey on the Signs tab', async () => {
    await renderAbout(['/about/signs'], 'signs')
    expect(
      await screen.findByText(/All 35,714 entries of the book/),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/digitized by a joint team led by E\. Jiménez\. The/),
    ).toBeInTheDocument()
    expect(screen.getByText(/the entry is marked “cf\.”/)).toBeInTheDocument()
    expect(
      screen.getByText(/printed wrongly \(3772, 14590\)/),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(/is currently being digitized/),
    ).not.toBeInTheDocument()
  })
})
