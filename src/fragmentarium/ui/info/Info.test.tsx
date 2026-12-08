import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Info from 'fragmentarium/ui/info/Info'
import FragmentService from 'fragmentarium/application/FragmentService'
import { FindspotService } from 'fragmentarium/application/FindspotService'
import DossiersService from 'dossiers/application/DossiersService'
import AfoRegisterService from 'afo-register/application/AfoRegisterService'
import { Fragment } from 'fragmentarium/domain/fragment'
import { Genres } from 'fragmentarium/domain/Genres'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import Details from 'fragmentarium/ui/info/Details'
import { mesopotamianDateFactory } from 'test-support/date-fixtures'
import { colophonFactory } from 'test-support/colophon-fixtures'
import { ResearchProjects } from 'research-projects/researchProject'

jest.mock('fragmentarium/application/FragmentService')
jest.mock('fragmentarium/application/FindspotService')
jest.mock('dossiers/application/DossiersService')
jest.mock('afo-register/application/AfoRegisterService')

type DetailsProps = Pick<
  React.ComponentProps<typeof Details>,
  'updateGenres' | 'updateScript' | 'updateDate' | 'updateDatesInText'
>

let detailsProps: DetailsProps

jest.mock('fragmentarium/ui/info/Details', () => ({
  __esModule: true,
  default: (props: DetailsProps) => {
    detailsProps = props
    return <div data-testid="details" />
  },
}))

jest.mock('afo-register/ui/AfoRegisterFragmentRecords', () => ({
  __esModule: true,
  default: () => <div data-testid="afo-register" />,
}))

const fragmentServiceMock = new (FragmentService as jest.Mock<
  jest.Mocked<FragmentService>
>)()
const findspotServiceMock = new (FindspotService as jest.Mock<
  jest.Mocked<FindspotService>
>)()
const dossiersServiceMock = new (DossiersService as jest.Mock<
  jest.Mocked<DossiersService>
>)()
const afoRegisterServiceMock = new (AfoRegisterService as jest.Mock<
  jest.Mocked<AfoRegisterService>
>)()

const fragment = fragmentFactory.build({}, { transient: { chance: undefined } })
const bareFragment = fragmentFactory.build(
  { uncuratedReferences: null, colophon: undefined, projects: [] },
  { associations: { externalNumbers: {} } },
)
const richFragment = fragmentFactory.build({
  uncuratedReferences: [{ document: 'CDLI', pages: [1] }],
  colophon: colophonFactory.build(),
  projects: [ResearchProjects.CAIC],
  externalNumbers: { cdliNumber: 'P000001' },
})
const saved = Promise.resolve(fragment)
const onSave = jest.fn<Promise<Fragment>, [() => Promise<Fragment>]>()
const enqueueSave = jest.fn<Promise<Fragment>, [() => Promise<Fragment>]>()

beforeEach(() => {
  onSave.mockImplementation((save: () => Promise<Fragment>) => save())
  enqueueSave.mockImplementation((save: () => Promise<Fragment>) => save())
})

function renderInfo(shown: Fragment = fragment): void {
  render(
    <MemoryRouter>
      <Info
        fragment={shown}
        fragmentService={fragmentServiceMock}
        findspotService={findspotServiceMock}
        dossiersService={dossiersServiceMock}
        afoRegisterService={afoRegisterServiceMock}
        onSave={onSave}
        enqueueSave={enqueueSave}
      />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  jest.clearAllMocks()
})

describe('Info wires the detail editors to the fragment service', () => {
  it('routes a genre change through onSave', () => {
    renderInfo()
    fragmentServiceMock.updateGenres.mockReturnValue(saved)
    const genres = Genres.fromJson([])

    detailsProps.updateGenres(genres)

    expect(fragmentServiceMock.updateGenres).toHaveBeenCalledWith(
      fragment.number,
      genres,
    )
    expect(onSave).toHaveBeenCalledWith(expect.any(Function))
  })

  it('routes a script change through the save queue', () => {
    renderInfo()
    fragmentServiceMock.updateScript.mockReturnValue(saved)

    const returned = detailsProps.updateScript(fragment.script)

    expect(fragmentServiceMock.updateScript).toHaveBeenCalledWith(
      fragment.number,
      fragment.script,
    )
    expect(returned).toBe(saved)
    expect(enqueueSave).toHaveBeenCalledWith(expect.any(Function))
    expect(onSave).not.toHaveBeenCalled()
  })

  it('saves a date, sending its dto', () => {
    renderInfo()
    fragmentServiceMock.updateDate.mockReturnValue(saved)
    const date = mesopotamianDateFactory.build()

    detailsProps.updateDate(date)

    expect(fragmentServiceMock.updateDate).toHaveBeenCalledWith(
      fragment.number,
      date.toDto(),
    )
    expect(enqueueSave).toHaveBeenCalledWith(expect.any(Function))
  })

  it('clears the date when there is none', () => {
    renderInfo()
    fragmentServiceMock.updateDate.mockReturnValue(saved)

    detailsProps.updateDate()

    expect(fragmentServiceMock.updateDate).toHaveBeenCalledWith(
      fragment.number,
      undefined,
    )
  })

  it('saves every date in text as a dto', () => {
    renderInfo()
    fragmentServiceMock.updateDatesInText.mockReturnValue(saved)
    const [date, otherDate] = mesopotamianDateFactory.buildList(2)

    detailsProps.updateDatesInText([date, otherDate])

    expect(fragmentServiceMock.updateDatesInText).toHaveBeenCalledWith(
      fragment.number,
      [date.toDto(), otherDate.toDto()],
    )
    expect(enqueueSave).toHaveBeenCalledWith(expect.any(Function))
  })
})

describe('the optional sections follow the fragment', () => {
  const headings = ['Colophon', 'Projects', 'Resources']

  it.each(headings)(
    'hides the %s section when there is nothing to show',
    (heading) => {
      renderInfo(bareFragment)

      expect(
        screen.queryByRole('heading', { name: heading }),
      ).not.toBeInTheDocument()
    },
  )

  it('hides the uncurated references when there are none', () => {
    renderInfo(bareFragment)

    expect(screen.queryByText(/uncurated/i)).not.toBeInTheDocument()
  })

  it.each(headings)(
    'shows the %s section when the fragment has one',
    (heading) => {
      renderInfo(richFragment)

      expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument()
    },
  )

  it('shows the uncurated references when the fragment has them', () => {
    renderInfo(richFragment)

    expect(screen.getByText(/uncurated/i)).toBeInTheDocument()
  })
})
