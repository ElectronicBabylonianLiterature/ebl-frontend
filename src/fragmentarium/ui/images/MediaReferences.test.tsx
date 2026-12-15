import React from 'react'
import { render, screen } from '@testing-library/react'
import MediaReferences from 'fragmentarium/ui/images/MediaReferences'
import { mediaFixture } from 'fragmentarium/ui/images/gallery.testSupport'
import {
  bibliographyEntryFactory,
  referenceFactory,
} from 'test-support/bibliography-fixtures'

const entry = bibliographyEntryFactory.build()

test('renders nothing without references', () => {
  const { container } = render(
    <MediaReferences media={mediaFixture()} fragmentReferences={[]} />,
  )
  expect(container).toBeEmptyDOMElement()
})

test('cites a reference known to the fragment with its pages', () => {
  const fragmentReference = referenceFactory.build(
    {},
    { associations: { document: entry } },
  )
  render(
    <MediaReferences
      media={mediaFixture({
        type: 'COPY',
        references: [{ id: entry.id, pages: '23' }],
      })}
      fragmentReferences={[fragmentReference]}
    />,
  )
  const list = screen.getByRole('list', { name: 'Media references' })
  expect(list).toHaveTextContent(entry.primaryAuthor)
  expect(list).toHaveTextContent('23')
})

test('shows unknown references by id, pages and notes', () => {
  render(
    <MediaReferences
      media={mediaFixture({
        references: [
          { id: 'unknown2020', pages: '5', notes: 'plate' },
          { id: 'bare2021' },
        ],
      })}
      fragmentReferences={[]}
    />,
  )
  expect(screen.getByText('unknown2020, 5 [plate]')).toBeVisible()
  expect(screen.getByText('bare2021')).toBeVisible()
})
