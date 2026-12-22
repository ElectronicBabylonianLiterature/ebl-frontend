import { fireEvent, screen, waitFor } from '@testing-library/react'
import { waitForSpinnerToBeRemoved } from 'test-support/waitForSpinnerToBeRemoved'
import { referenceFactory } from 'test-support/bibliography-fixtures'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import { folioFactory } from 'test-support/fragment-data-fixtures'
import { Fragment } from 'fragmentarium/domain/fragment'
import type { MediaGalleryServices } from 'fragmentarium/application/MediaGalleryContext'
import { galleryServices } from 'fragmentarium/ui/images/gallery.testSupport'
import {
  createFragmentViewHarness,
  fragmentNumber,
} from 'fragmentarium/ui/fragment/FragmentView.testSupport'

describe('Fragment is loaded', () => {
  let fragment: Fragment
  let selectedFolio: Fragment['folios'][number]
  let harness: ReturnType<typeof createFragmentViewHarness>

  async function renderAndWaitForLoadedFragment(): Promise<void> {
    harness.renderFragmentView(
      fragmentNumber,
      selectedFolio.name,
      selectedFolio.number,
      'folio',
    )
    await waitForSpinnerToBeRemoved(screen)
  }

  beforeEach(() => {
    harness = createFragmentViewHarness()
    const folios = [
      folioFactory.build({ name: 'WGL' }),
      folioFactory.build({ name: 'AKG' }),
    ]
    fragment = fragmentFactory
      .build(
        {
          number: fragmentNumber,
          atf: '1. ku',
          hasPhoto: true,
        },
        { associations: { folios } },
      )
      .setReferences(referenceFactory.buildList(2))
    selectedFolio = fragment.folios[0]
    harness.fragmentService.find.mockReturnValue(Promise.resolve(fragment))
    harness.fragmentService.updateGenres.mockReturnValue(
      Promise.resolve(fragment),
    )
  })

  it('Queries the Fragmentarium API with given parameters', async () => {
    await renderAndWaitForLoadedFragment()
    expect(harness.fragmentService.find).toBeCalledWith(fragmentNumber)
  })

  it('Shows the fragment number', async () => {
    await renderAndWaitForLoadedFragment()
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      fragmentNumber,
    )
  })

  it('Shows pager', async () => {
    await renderAndWaitForLoadedFragment()
    expect(screen.getByLabelText('Next')).toBeVisible()
  })

  it('disables tagging for a legacy photo without media access', async () => {
    await renderAndWaitForLoadedFragment()
    expect(screen.getByRole('button', { name: 'Tag signs' })).toBeDisabled()
  })

  it('Selects active folio', async () => {
    await renderAndWaitForLoadedFragment()
    await waitFor(() =>
      expect(
        screen.getByRole('tab', {
          name: `${selectedFolio.humanizedName} Folio ${selectedFolio.number}`,
        }),
      ).toHaveAttribute('aria-selected', 'true'),
    )
  })
})

describe('Fragment without an image is loaded', () => {
  let fragment: Fragment
  let harness: ReturnType<typeof createFragmentViewHarness>

  async function renderAndWaitForFragment(): Promise<void> {
    harness.renderFragmentView(fragment.number, null, null, null)
    await waitForSpinnerToBeRemoved(screen)
  }

  beforeEach(() => {
    harness = createFragmentViewHarness()
    fragment = fragmentFactory.build(
      {
        number: fragmentNumber,
        atf: '1. ku',
        hasPhoto: false,
      },
      { associations: { folios: [], references: [] } },
    )
    harness.fragmentService.find.mockReturnValue(Promise.resolve(fragment))
  })

  it('Tag signs button is disabled', async () => {
    await renderAndWaitForFragment()
    expect(screen.getByText('Tag signs')).toBeDisabled()
  })
})

describe('Tag signs access', () => {
  const photo: Fragment['mediaSummary'] = { count: 1, types: ['PHOTO'] }
  const tagSigns = { name: 'Tag signs' }

  async function showFragment({
    mediaSummary,
    hasPhoto = true,
    scopes = ['read:fragments', 'annotate:fragments'],
    media = galleryServices(),
  }: {
    mediaSummary?: Fragment['mediaSummary']
    hasPhoto?: boolean
    scopes?: string[]
    media?: MediaGalleryServices | null
  }): Promise<void> {
    const harness = createFragmentViewHarness(scopes)
    const fragment = fragmentFactory.build(
      { number: fragmentNumber, hasPhoto, mediaSummary },
      { associations: { folios: [], references: [] } },
    )
    harness.fragmentService.find.mockResolvedValue(fragment)
    harness.renderFragmentView(fragmentNumber, null, null, 'cdli', media)
    await waitForSpinnerToBeRemoved(screen)
    expect(harness.fragmentService.findPhoto).not.toHaveBeenCalled()
  }

  function expectDisabled(reason: RegExp): void {
    const button = screen.getByRole('button', tagSigns)
    expect(button).toBeDisabled()
    expect(button).toHaveAccessibleDescription(reason)
    expect(screen.queryByRole('link', tagSigns)).not.toBeInTheDocument()
  }

  it('allows authorized tagging for a media-only PHOTO', async () => {
    await showFragment({ mediaSummary: photo, hasPhoto: false })
    expect(screen.getByRole('link', tagSigns)).toHaveAttribute(
      'href',
      '/library/K%2CK.1/annotate',
    )
  })

  it('allows a photo even when a copy is primary', async () => {
    await showFragment({
      hasPhoto: false,
      mediaSummary: {
        count: 2,
        types: ['COPY', 'PHOTO'],
        primary: { id: 'copy', type: 'COPY' },
      },
    })
    expect(screen.getByRole('link', tagSigns)).toBeVisible()
  })

  it.each([1, 2])(
    'keeps Images available when COPY is the only known type at count %i',
    async (count: number): Promise<void> => {
      await showFragment({ mediaSummary: { count, types: ['COPY'] } })
      expect(screen.getByRole('tab', { name: 'Images' })).toBeVisible()
      expectDisabled(/No photograph/)
    },
  )

  it('ignores the legacy flag without an authorized summary', async () => {
    await showFragment({})
    expectDisabled(/No photograph/)
  })

  it('requires an available gallery even with a photo summary', async () => {
    await showFragment({ mediaSummary: photo, media: null })
    expectDisabled(/media gallery is unavailable/)
    fireEvent.focus(
      screen.getByRole('group', { name: 'Why Tag signs is unavailable' }),
    )
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'The media gallery is unavailable.',
    )
  })

  it.each(['read:fragments', 'annotate:fragments'])(
    'denies tagging when the only permission is %s',
    async (permission: string): Promise<void> => {
      await showFragment({ mediaSummary: photo, scopes: [permission] })
      expectDisabled(/permission to read and annotate/)
    },
  )
})
