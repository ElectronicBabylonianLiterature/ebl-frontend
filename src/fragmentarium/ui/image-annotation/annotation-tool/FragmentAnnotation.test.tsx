import React from 'react'
import AnnotationSession from 'fragmentarium/ui/image-annotation/annotation-tool/AnnotationSession.testSupport'
import FragmentService from 'fragmentarium/application/FragmentService'
import SignService from 'signs/application/SignService'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import FragmentAnnotation from 'fragmentarium/ui/image-annotation/annotation-tool/FragmentAnnotation'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import { signFactory } from 'test-support/sign-fixtures'
import Annotation, {
  AnnotationTokenType,
  isBoundingBoxLargeEnough,
} from 'fragmentarium/domain/annotation'
import userEvent from '@testing-library/user-event'

import textLine from 'test-support/lines/text-line'
import { Text } from 'transliteration/domain/text'
import ApiClient from 'http/ApiClient'
import SignRepository from 'signs/infrastructure/SignRepository'
import { MemoryRouter } from 'react-router-dom'
import { createAnnotationTokens } from 'fragmentarium/ui/image-annotation/annotation-tool/mapTokensToAnnotationTokens'

global.ResizeObserver = ResizeObserver

jest.mock('fragmentarium/application/FragmentService')
jest.mock('http/ApiClient')

const fragmentService = new (FragmentService as jest.Mock<
  jest.Mocked<FragmentService>
>)()
const apiClient = new (ApiClient as jest.Mock<jest.Mocked<ApiClient>>)()
const signsRepository = new SignRepository(apiClient)
const signService = new SignService(signsRepository)

const sign = signFactory.build()

const text = new Text({ lines: [textLine] })
const fragment = fragmentFactory.build({ number: 'Test.Fragment', text: text })
const tokens = createAnnotationTokens(fragment.text)

const initialAnnotation = new Annotation(
  { x: 50, y: 50, width: 10, height: 10, type: 'RECTANGLE' },
  {
    id: 'id_1',
    type: AnnotationTokenType.HasSign,
    value: 'erin₂',
    path: [0, 0, 0],
    signName: 'EREN₂',
  },
)

const initial = {
  fragmentNumber: fragment.number,
  mediaId: 'photo',
  revision: 'one',
  textRevision: 'a'.repeat(64),
  annotationRevision: 0,
  annotations: [initialAnnotation],
}
const target = document.createElement('div')
beforeEach(() => document.body.appendChild(target))
afterEach(() => target.remove())
const setup = async (): Promise<void> => {
  jest.spyOn(signsRepository, 'search').mockReturnValue(Promise.resolve([sign]))
  jest
    .spyOn(fragmentService, 'updateAnnotations')
    .mockResolvedValue({ ...initial, annotationRevision: 1 })

  render(
    <MemoryRouter>
      <FragmentAnnotation
        size={{ width: 1000, height: 1000 }}
        target={target}
        initial={initial}
        pan={false}
        detailBlocked={false}
        invalidate={jest.fn()}
        remember={jest.fn()}
        setBusy={jest.fn()}
        tokens={await signService.associateSigns(tokens)}
        fragmentService={fragmentService}
      />
    </MemoryRouter>,
    { wrapper: AnnotationSession },
  )
  jest
    .spyOn(screen.getByTestId('annotation__target'), 'getBoundingClientRect')
    .mockReturnValue({
      left: -55,
      top: -55,
      width: 100,
      height: 100,
    } as DOMRect)
}
it('hover with disabled content', async () => {
  await setup()
  expect(screen.getByTestId('annotation__box')).toBeVisible()
  await userEvent.hover(screen.getByTestId('annotation__target'))
  expect(screen.queryByText('Delete')).not.toBeInTheDocument()
})

it('hover makes editor button dark', async () => {
  await setup()
  await userEvent.click(screen.getByText('Show Card'))
  expect(screen.getByTestId('annotation__box')).toBeVisible()
  await userEvent.hover(screen.getByTestId('annotation__target'))
  await screen.findByText('Delete')
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'erin₂' })).toHaveClass(
      'btn-dark',
    ),
  )
})

it('Change existing annotation', async () => {
  await setup()
  expect(screen.getAllByText(/erin₂/).length).toBe(3)
  expect(screen.getByTestId('annotation__box')).toBeVisible()
  fireEvent.keyDown(screen.getByTestId('annotation__box'), {
    key: 'y',
    code: 'y',
    keyCode: 89,
    charCode: 89,
  })
  await userEvent.click(screen.getByTestId('annotation__target'))
  await userEvent.click(screen.getByText('Show Card'))
  await waitFor(() => expect(screen.getByText(/change existing/)).toBeVisible())
  await userEvent.click(screen.getByRole('button', { name: 'kur' }))
  await userEvent.hover(screen.getByTestId('annotation__target'))
  await screen.findByText('Delete')
  await waitFor(() => expect(screen.getAllByText(/kur/).length).toBe(4))
  const expectedData = tokens.flat().filter((token) => token.value === 'kur')[0]
  const expectedAnnotation = new Annotation(initialAnnotation.geometry, {
    id: initialAnnotation.data.id,
    value: 'kur',
    type: AnnotationTokenType.HasSign,
    path: expectedData.path,
    signName: sign.name,
  })
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))
  await screen.findByRole('button', { name: 'Save' })
  expect(fragmentService.updateAnnotations).toHaveBeenCalledWith({
    ...initial,
    annotations: [expectedAnnotation],
  })
})

it('Generate Annotations', async () => {
  await setup()
  jest.spyOn(fragmentService, 'generateAnnotations').mockReturnValue(
    Promise.resolve({
      ...initial,
      annotations: [
        new Annotation(
          { x: 50, y: 50, width: 10, height: 10, type: 'RECTANGLE' },
          {
            id: 'id_2',
            value: '',
            type: AnnotationTokenType.Blank,
            path: [-1],
            signName: '',
          },
        ),
      ],
    }),
  )
  await userEvent.click(
    screen.getByRole('button', { name: 'Generate Annotations' }),
  )
  expect(fragmentService.generateAnnotations).toHaveBeenCalledTimes(1)
  await waitFor(() =>
    expect(screen.getAllByTestId('annotation__box').length).toBe(2),
  )
})
it('Shows an error when generating annotations fails', async () => {
  await setup()
  jest
    .spyOn(fragmentService, 'generateAnnotations')
    .mockRejectedValue(new Error('Generating failed'))

  await userEvent.click(
    screen.getByRole('button', { name: 'Generate Annotations' }),
  )

  expect(await screen.findByText(/Generating failed/)).toBeInTheDocument()
})
it('Change existing annotation mode and then back to default mode', async () => {
  await setup()
  expect(screen.getByTestId('annotation__box')).toBeVisible()
  fireEvent.keyDown(screen.getByTestId('annotation__box'), {
    key: 'y',
    code: 'y',
    keyCode: 89,
    charCode: 89,
  })
  await userEvent.click(screen.getByTestId('annotation__target'))
  await waitFor(() => expect(screen.getByText(/change existing/)).toBeVisible())
  fireEvent.keyDown(document, { key: 'Escape', keyCode: 27 })
  await waitFor(() => expect(screen.getByText(/default/)).toBeVisible())
})
it('delete specific annotation', async () => {
  await setup()
  await userEvent.click(screen.getByText('Show Card'))
  expect(screen.getByTestId('annotation__box')).toBeVisible()
  await userEvent.hover(screen.getByTestId('annotation__target'))
  await screen.findByText('Delete')
  await userEvent.click(screen.getByText('Delete'))
  await waitFor(() =>
    expect(screen.queryByTestId('annotation__box')).not.toBeInTheDocument(),
  )
  expect(fragmentService.updateAnnotations).toHaveBeenCalledWith({
    ...initial,
    annotations: [],
  })
})

it('delete everything', async () => {
  await setup()
  await userEvent.click(screen.getByText('Show Card'))
  const confirmMock = jest
    .spyOn(window, 'confirm')
    .mockImplementation(() => true)
  expect(screen.getByTestId('annotation__box')).toBeVisible()
  await userEvent.click(screen.getByText('Delete all'))
  expect(confirmMock).toHaveBeenCalledTimes(1)
  await waitFor(() => {
    expect(screen.queryByTestId('annotation__box')).not.toBeInTheDocument()
  })
  expect(fragmentService.updateAnnotations).toHaveBeenCalledWith({
    ...initial,
    annotations: [],
  })
})

it('isBoundingBoxLargeEnough', () => {
  const geometryTooSmallToKeep = {
    x: 0,
    y: 0,
    height: 0,
    width: 0,
    type: 'RECTANGLE',
  }
  const geometryLargeEnough = {
    x: 0,
    y: 0,
    height: 0.35,
    width: 0.35,
    type: 'RECTANGLE',
  }
  expect(isBoundingBoxLargeEnough(geometryTooSmallToKeep)).toBe(false)
  expect(isBoundingBoxLargeEnough(geometryLargeEnough)).toBe(true)
})
