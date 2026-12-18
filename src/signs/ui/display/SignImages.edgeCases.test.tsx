import { deferred } from 'test-support/concurrencyLimiterHelpers'
import { screen } from '@testing-library/react'
import { waitForSpinnerToBeRemoved } from 'test-support/waitForSpinnerToBeRemoved'
import {
  sortScriptsByPeriod,
  sortVariants,
} from 'signs/ui/display/signImageGrouping'
import { CroppedAnnotation } from 'signs/domain/CroppedAnnotation'
import userEvent from '@testing-library/user-event'
import { mesopotamianDateFactory } from 'test-support/date-fixtures'
import { pcaClusteringFactory } from 'test-support/cropped-annotation-fixtures'
import {
  croppedAnnotations,
  renderSignImages,
  signService,
} from 'signs/ui/display/signImages.testSupport'

jest.mock('signs/application/SignService')

describe('Sign Images edge cases', () => {
  function annotationWith(
    overrides: Partial<CroppedAnnotation>,
  ): CroppedAnnotation {
    return { ...croppedAnnotations[0], ...overrides }
  }

  async function renderWith(annotations: CroppedAnnotation[]): Promise<void> {
    signService.getCentroidImages.mockReturnValue(
      Promise.resolve({ items: annotations }),
    )
    renderSignImages()
    await waitForSpinnerToBeRemoved(screen)
  }

  it('shows an unrecognised form label unchanged', async () => {
    await renderWith([
      annotationWith({
        annotationId: 'odd-form',
        pcaClustering: pcaClusteringFactory.build({
          ...croppedAnnotations[0].pcaClustering,
          form: 'unclustered',
        }),
      }),
    ])

    expect(screen.getByTitle('unclustered')).toBeInTheDocument()
  })

  it('keeps the centroids when no annotation carries a cluster', async () => {
    await renderWith([
      annotationWith({
        annotationId: 'no-cluster',
        script: 'MA',
        pcaClustering: undefined,
      }),
    ])

    await userEvent.click(
      screen.getByRole('button', { name: /Middle Assyrian/ }),
    )

    expect(signService.getClusterVariants).not.toHaveBeenCalled()
  })

  it('opens a cluster from a visible variant when its centroid is unavailable', async () => {
    const preview = annotationWith({
      pcaClustering: pcaClusteringFactory.build({
        ...croppedAnnotations[0].pcaClustering,
        isCentroid: false,
      }),
    })
    signService.getClusterVariants.mockResolvedValueOnce({
      items: [preview, { ...preview, fragmentNumber: 'K.123' }],
    })
    await renderWith([preview])

    expect(screen.getByTitle('Canonical 1')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Unclassified/ }))

    expect(await screen.findByText('K.123')).toBeInTheDocument()
    expect(screen.getByText(preview.fragmentNumber)).toBeInTheDocument()
  })

  it('cancels outstanding cluster pages on unmount', async () => {
    const pending = deferred<{ items: CroppedAnnotation[] }>()
    signService.getClusterVariants.mockReturnValueOnce(pending.promise)
    signService.getCentroidImages.mockResolvedValueOnce({
      items: [croppedAnnotations[0]],
    })
    const { unmount } = renderSignImages()
    await waitForSpinnerToBeRemoved(screen)
    await userEvent.click(screen.getByRole('button', { name: /Unclassified/ }))
    const signal = signService.getClusterVariants.mock.calls[0][3]

    unmount()
    expect(signal?.aborted).toBe(true)
    pending.resolve({ items: [] })
  })

  it('does not refetch the variants when a period is reopened', async () => {
    signService.getClusterVariants.mockReturnValue(
      Promise.resolve({ items: [annotationWith({ script: 'MA' })] }),
    )
    await renderWith([annotationWith({ script: 'MA' })])
    const period = screen.getByRole('button', { name: /Middle Assyrian/ })

    await userEvent.click(period)
    await userEvent.click(period)
    await userEvent.click(period)

    expect(signService.getClusterVariants).toHaveBeenCalledTimes(1)
  })
})

describe('sortScriptsByPeriod', () => {
  it('orders the scripts by their period, unclassified last', () => {
    expect(
      sortScriptsByPeriod({ '': [1], MA: [2], NA: [3] }).map(
        ([script]) => script,
      ),
    ).toEqual(['MA', 'NA', ''])
  })

  it('refuses a script that is not a known period', () => {
    expect(() => sortScriptsByPeriod({ XX: [1] })).toThrow(
      'XX has to be one of',
    )
  })
})

describe('Sign Images optional annotation data', () => {
  const base = croppedAnnotations[0]

  async function renderWithAnnotations(
    annotations: CroppedAnnotation[],
  ): Promise<void> {
    signService.getCentroidImages.mockReturnValue(
      Promise.resolve({ items: annotations }),
    )
    renderSignImages()
    await waitForSpinnerToBeRemoved(screen)
  }

  it('renders an annotation without a label', async () => {
    await renderWithAnnotations([{ ...base, label: undefined }])

    expect(screen.getByTitle('Canonical 1')).toBeInTheDocument()
  })

  it.each([
    ['canonical', 'Canonical'],
    ['variant', 'Variant'],
  ])('titles the unnumbered %s form "%s"', async (form, title) => {
    await renderWithAnnotations([
      {
        ...base,
        pcaClustering: pcaClusteringFactory.build({
          ...base.pcaClustering,
          form,
        }),
      },
    ])

    expect(screen.getByTitle(title)).toBeInTheDocument()
  })

  it('keeps the annotations of a cluster whose variants fail to load', async () => {
    signService.getClusterVariants.mockReturnValue(
      Promise.resolve({ items: [] }),
    )
    await renderWithAnnotations([
      { ...base, script: 'MA' },
      {
        ...base,
        annotationId: 'no-cluster',
        script: 'MA',
        pcaClustering: undefined,
      },
    ])

    await userEvent.click(
      screen.getByRole('button', { name: /Middle Assyrian/ }),
    )

    expect(signService.getClusterVariants).toHaveBeenCalledTimes(1)
  })

  it('shows the date of an annotation that has one, sorted first', async () => {
    const dated = {
      ...base,
      annotationId: 'dated',
      date: mesopotamianDateFactory.build(),
    }
    await renderWithAnnotations([dated])

    expect(screen.getByTitle('Canonical 1')).toBeInTheDocument()
    expect(sortVariants([base, dated])[0]).toBe(dated)
  })

  it('labels a group whose form is blank', async () => {
    signService.getClusterVariants.mockReturnValue(
      Promise.resolve({ items: [] }),
    )
    await renderWithAnnotations([
      {
        ...base,
        script: 'MA',
        pcaClustering: pcaClusteringFactory.build({
          ...base.pcaClustering,
          form: '',
        }),
      },
    ])

    await userEvent.click(
      screen.getByRole('button', { name: /Middle Assyrian/ }),
    )

    expect(await screen.findByText('Unknown form:')).toBeInTheDocument()
  })
})
