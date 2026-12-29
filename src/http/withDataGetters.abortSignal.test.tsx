import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import FragmentService from 'fragmentarium/application/FragmentService'
import SignService from 'signs/application/SignService'
import MarkupService from 'markup/application/MarkupService'
import Annotator from 'fragmentarium/ui/image-annotation/Annotator'
import { MediaGalleryContext } from 'fragmentarium/application/MediaGalleryContext'
import { galleryServices } from 'fragmentarium/ui/images/gallery.testSupport'
import { photo } from 'fragmentarium/ui/image-annotation/annotation.testSupport'
import PeriodSearchFormGroup from 'fragmentarium/ui/search/SearchFormPeriod'
import Markup from 'markup/ui/markup'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import { PeriodString } from 'query/FragmentQuery'
import { expectAbortedOnUnmount, pendingRead } from 'test-support/pendingRead'

jest.mock('fragmentarium/application/FragmentService')
jest.mock('signs/application/SignService')
jest.mock('markup/application/MarkupService')

const fragmentService = new (FragmentService as jest.Mock<
  jest.Mocked<FragmentService>
>)()
const signService = new (SignService as jest.Mock<jest.Mocked<SignService>>)()
const markupService = new (MarkupService as jest.Mock<
  jest.Mocked<MarkupService>
>)()
const fragment = fragmentFactory.build({ textRevision: 'a'.repeat(64) })

it.each(['display', 'signs'])(
  'Annotator aborts the %s request',
  async (stage) => {
    const pending = pendingRead()
    const media = galleryServices([photo])
    fragmentService.fetchFreshFragment.mockResolvedValue(fragment)
    fragmentService.findAnnotations.mockResolvedValue({
      fragmentNumber: fragment.number,
      mediaId: photo.id,
      revision: 'one',
      textRevision: 'a'.repeat(64),
      annotationRevision: 0,
      annotations: [],
    })
    signService.associateSigns.mockResolvedValue([])
    if (stage === 'display')
      media.binaryLoader.fetch.mockImplementation(pending.read)
    else signService.associateSigns.mockImplementation(pending.read)
    const { unmount } = render(
      <MediaGalleryContext.Provider value={media}>
        <Annotator
          number={fragment.number}
          fragmentService={fragmentService}
          signService={signService}
        />
      </MediaGalleryContext.Provider>,
    )
    await expectAbortedOnUnmount(pending, unmount)
    expect(fragmentService.findPhoto).not.toHaveBeenCalled()
  },
)

it('PeriodSearchFormGroup passes its signal to fetchPeriods', async () => {
  const pending = pendingRead()
  fragmentService.fetchPeriods.mockImplementation(pending.read)

  const { unmount } = render(
    <PeriodSearchFormGroup
      scriptPeriod=""
      scriptPeriodModifier=""
      onChangeScriptPeriod={jest.fn()}
      onChangeScriptPeriodModifier={jest.fn()}
      fragmentService={fragmentService}
    />,
  )

  await expectAbortedOnUnmount(pending, unmount)
})

it('Markup passes its signal to fromString', async () => {
  const pending = pendingRead()
  markupService.fromString.mockImplementation(pending.read)

  const { unmount } = render(
    <Markup text="some text" markupService={markupService} />,
  )

  await expectAbortedOnUnmount(pending, unmount)
  expect(markupService.fromString).toHaveBeenCalledWith(
    'some text',
    pending.signals[0],
  )
})

it('PeriodSearchFormGroup reports a cleared period as empty', async () => {
  const onChangeScriptPeriod = jest.fn()
  fragmentService.fetchPeriods.mockResolvedValue(['Neo-Assyrian'])
  render(
    <PeriodSearchFormGroup
      scriptPeriod={'Neo-Assyrian' as PeriodString}
      scriptPeriodModifier=""
      onChangeScriptPeriod={onChangeScriptPeriod}
      onChangeScriptPeriodModifier={jest.fn()}
      fragmentService={fragmentService}
    />,
  )
  const periodSelect = await screen.findByLabelText('select-period')

  fireEvent.keyDown(periodSelect, { key: 'Backspace' })

  expect(onChangeScriptPeriod).toHaveBeenCalledWith('')
})
