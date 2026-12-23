import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import SummaryThumbnail from 'fragmentarium/ui/search/SummaryThumbnail'
import mockObjectUrl from 'test-support/mockObjectUrl'

const fragmentNumber = 'K.1'
const preview = `Preview of ${fragmentNumber}`
const image = new Blob(['image'], { type: 'image/jpeg' })
const objectUrl = 'blob:summary'
mockObjectUrl(objectUrl)

function thumbnail(data: Blob | null = image, linked = true): JSX.Element {
  return (
    <SummaryThumbnail
      fragmentNumber={fragmentNumber}
      image={data}
      linked={linked}
    />
  )
}

test('renders nothing until a thumbnail blob is available', () => {
  render(thumbnail(null))

  expect(screen.queryByRole('img')).not.toBeInTheDocument()
  expect(screen.queryByRole('link')).not.toBeInTheDocument()
  expect(URL.createObjectURL).not.toHaveBeenCalled()
})

test('renders the object URL created from the authorized thumbnail', () => {
  render(thumbnail())

  expect(URL.createObjectURL).toHaveBeenCalledWith(image)
  expect(screen.getByAltText(preview)).toHaveAttribute('src', objectUrl)
})

test('leaves the card empty when object URL creation fails', () => {
  jest.spyOn(URL, 'createObjectURL').mockImplementationOnce(() => {
    throw new Error('URL unavailable')
  })
  render(thumbnail())

  expect(screen.queryByRole('img')).not.toBeInTheDocument()
  expect(screen.queryByRole('link')).not.toBeInTheDocument()
})

test('hides a broken image and link until a replacement blob arrives', () => {
  const { rerender } = render(thumbnail())

  fireEvent.error(screen.getByAltText(preview))
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
  expect(screen.queryByRole('link')).not.toBeInTheDocument()

  const replacement = 'blob:replacement'
  jest.spyOn(URL, 'createObjectURL').mockReturnValueOnce(replacement)
  rerender(thumbnail(new Blob(['replacement'], { type: 'image/jpeg' })))
  expect(URL.revokeObjectURL).toHaveBeenCalledWith(objectUrl)
  expect(screen.getByAltText(preview)).toHaveAttribute('src', replacement)
})

describe('thumbnail navigation parity with the hydrated card', () => {
  it('links to the fragment in a new tab', () => {
    render(thumbnail())

    const link = screen.getByRole('link', { name: preview })

    expect(link).toHaveAttribute('href', `/library/${fragmentNumber}`)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('wraps the resolved image in the fragment link', () => {
    render(thumbnail())

    const link = screen.getByRole('link')
    expect(link).toContainElement(screen.getByAltText(preview))
  })

  it('lazy-loads the image', () => {
    render(thumbnail())

    const thumbnailImage = screen.getByAltText(preview)
    expect(thumbnailImage).toHaveAttribute('loading', 'lazy')
    expect(thumbnailImage).toHaveAttribute('decoding', 'async')
    expect(thumbnailImage).toHaveClass('img-fluid')
  })

  it('renders no anchor when linking is disabled', () => {
    render(thumbnail(image, false))

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.getByAltText(preview)).toBeVisible()
  })
})

test('links authenticated binary thumbnails by default', () => {
  const { unmount } = render(
    <SummaryThumbnail fragmentNumber={fragmentNumber} image={image} />,
  )
  expect(screen.getByAltText(preview)).toHaveAttribute('src', objectUrl)
  expect(screen.getByRole('link')).toHaveAttribute(
    'href',
    `/library/${fragmentNumber}`,
  )
  unmount()
  expect(URL.revokeObjectURL).toHaveBeenCalledWith(objectUrl)
})
