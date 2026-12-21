import React from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import ResizeObserver from 'resize-observer-polyfill'
import userEvent from '@testing-library/user-event'
import { Context } from 'react-zoom-pan-pinch'
import MediaTileLayer from 'fragmentarium/ui/images/MediaTileLayer'
import { visibleTiles } from 'fragmentarium/ui/images/visibleTiles'
import MediaViewer from 'fragmentarium/ui/images/MediaViewer'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import { normalizeMediaRepresentations } from 'fragmentarium/infrastructure/mediaRepresentationMapper'
import {
  galleryServices,
  mediaFixture,
} from 'fragmentarium/ui/images/gallery.testSupport'

global.ResizeObserver = ResizeObserver
const tiles = { width: 6513, height: 17568, tileSize: 512, maxDivisor: 2 }
const display = {
  width: 1898,
  height: 5120,
  mimeType: 'image/jpeg',
  url: '/display',
}
const original = {
  width: 6513,
  height: 17568,
  mimeType: 'image/jpeg',
  url: '/file',
}
const viewport = { width: 512, height: 512, top: 0, left: 0 }
const devicePixelRatio = window.devicePixelRatio
afterEach(() => {
  jest.restoreAllMocks()
  jest.useRealTimers()
  Object.defineProperty(window, 'devicePixelRatio', {
    configurable: true,
    value: devicePixelRatio,
  })
})

test('does not request tiles before the transform viewport is attached', () => {
  jest.useFakeTimers()
  const { binaryLoader } = galleryServices()
  type TransformContext = React.ContextType<typeof Context>
  const context: Partial<TransformContext> = {
    wrapperComponent: null,
    onChange: () => () => undefined,
  }
  render(
    <Context.Provider value={context as TransformContext}>
      <MediaTileLayer
        tiles={tiles}
        previewWidth={display.width}
        fragmentNumber="K.1"
        mediaId="photo"
        binaryLoader={binaryLoader}
        onError={jest.fn()}
      />
    </Context.Provider>,
  )
  jest.advanceTimersByTime(100)
  expect(binaryLoader.fetch).not.toHaveBeenCalled()
})

test('selects only visible tiles at the right level, clipping partial edge tiles', () => {
  expect(
    visibleTiles(
      tiles,
      1898,
      { ...viewport, width: 2000 },
      { ...viewport, width: 20000, height: 20000 },
      { density: 1 },
    ),
  ).toEqual([])
  expect(
    visibleTiles(tiles, 1898, { ...viewport, width: 900 }, viewport, {
      density: 2,
    }),
  ).toEqual([])
  const near = visibleTiles(
    tiles,
    1898,
    { ...viewport, width: 3200, height: 8700 },
    viewport,
    { density: 1 },
  )
  expect(near[0].divisor).toBe(2)
  const edge = visibleTiles(
    tiles,
    1898,
    { ...tiles, top: -17408, left: -6144 },
    viewport,
    { density: 1 },
  )
  expect(edge).toHaveLength(1)
  expect(edge[0]).toMatchObject({ divisor: 1, x: 12, y: 34 })
  expect(edge[0].style).toEqual({
    left: 6144,
    top: 17408,
    width: 369,
    height: 160,
  })
})

test('drops untrusted tile geometry while preserving usable media', () => {
  const map = (raw: unknown) =>
    normalizeMediaRepresentations({ original, display, tiles: raw }, 'PHOTO')
  expect(map(tiles)?.tiles).toEqual(tiles)
  expect(map(null)?.tiles).toBeUndefined()
  expect(map({ ...tiles, revision: 'two' })?.tiles?.revision).toBe('two')
  expect(map({ ...tiles, revision: 1 })?.tiles).toBeUndefined()
  expect(
    map({ ...tiles, width: tiles.height, height: tiles.width })?.tiles,
  ).toBeDefined()
  expect(map({ ...tiles, width: 1 })?.tiles).toBeUndefined()
  expect(map({ ...tiles, maxDivisor: 99 })?.tiles).toBeUndefined()
  expect(map({ ...tiles, tileSize: 0 })?.display).toEqual(display)
})

test('loads detail through the current fragment, retaining preview and retry on tile failure', async () => {
  Object.defineProperty(window, 'devicePixelRatio', {
    configurable: true,
    value: 0,
  })
  jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:zoom')
  const rect = jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect')
  rect.mockImplementation(function (this: HTMLElement) {
    return (
      this.classList.contains('MediaTileLayer')
        ? { ...tiles, top: 0, left: 0 }
        : viewport
    ) as DOMRect
  })
  const media = mediaFixture({
    representations: {
      original: { ...original, mimeType: 'image/jpeg' },
      display: { ...display, mimeType: 'image/jpeg' },
      tiles,
      thumbnails: {},
    },
  })
  const { binaryLoader } = galleryServices([media])
  binaryLoader.fetch
    .mockResolvedValueOnce(new Blob(['preview'], { type: 'image/jpeg' }))
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue(new Blob(['tile'], { type: 'image/png' }))
  render(
    <MediaViewer
      fragment={fragmentFactory.build({ number: 'AO.5377' })}
      media={media}
      binaryLoader={binaryLoader}
    />,
  )
  expect(await screen.findByText(/Detail unavailable/)).toBeVisible()
  expect(screen.getByRole('img')).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Retry detail' }))
  await waitFor(() =>
    expect(screen.getByAltText('')).toHaveAttribute('src', 'blob:zoom'),
  )
  expect(binaryLoader.fetch).toHaveBeenLastCalledWith(
    {
      fragmentNumber: 'AO.5377',
      mediaId: media.id,
      representation: { divisor: 1, x: 0, y: 0 },
    },
    expect.any(AbortSignal),
  )
  expect(binaryLoader.fetch).toHaveBeenCalledTimes(3)
  expect(
    screen.getByRole('button', { name: 'Zoom to actual pixels' }),
  ).toBeVisible()
  fireEvent.error(screen.getByAltText(''))
  expect(screen.getByText(/Detail unavailable/)).toBeVisible()
})

test('a tile from the previous viewport cannot unlock editing after a pan', async () => {
  jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:zoom')
  let left = 0
  jest
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockImplementation(function (this: HTMLElement) {
      return (
        this.classList.contains('MediaTileLayer')
          ? { ...tiles, left, top: 0 }
          : viewport
      ) as DOMRect
    })
  const { binaryLoader } = galleryServices()
  binaryLoader.fetch.mockResolvedValue(
    new Blob(['tile'], { type: 'image/png' }),
  )
  const onPending = jest.fn()
  type TransformContext = React.ContextType<typeof Context>
  let update: () => void
  const context = {
    wrapperComponent: document.createElement('div'),
    transformState: { scale: 1 },
    onChange: (callback: () => void) => {
      update = callback
      return () => undefined
    },
  } as unknown as TransformContext
  render(
    <Context.Provider value={context}>
      <MediaTileLayer
        tiles={tiles}
        previewWidth={display.width}
        fragmentNumber="K.1"
        mediaId="photo"
        binaryLoader={binaryLoader}
        onPending={onPending}
        onError={jest.fn()}
      />
    </Context.Provider>,
  )
  const first = await screen.findByAltText('')
  const decode = (element: HTMLElement) => {
    Object.defineProperties(element, {
      naturalWidth: { value: 512 },
      naturalHeight: { value: 512 },
    })
    fireEvent.load(element)
  }
  left = -512
  update!()
  decode(first)
  expect(onPending).toHaveBeenLastCalledWith(true)
  await waitFor(() => expect(first).not.toBeInTheDocument())
  decode(await screen.findByAltText(''))
  expect(onPending).toHaveBeenLastCalledWith(false)
  left = -1024
  update!()
  expect(onPending).toHaveBeenLastCalledWith(true)
  await waitFor(() => expect(binaryLoader.fetch).toHaveBeenCalledTimes(3))
  expect(onPending).toHaveBeenLastCalledWith(true)
})
