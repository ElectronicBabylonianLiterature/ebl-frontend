import React from 'react'
import _ from 'lodash'
import { render, screen } from '@testing-library/react'
import { clickNth } from 'test-support/utils'
import WordReferencesInput, {
  keepGroups,
  toReferenceDto,
} from 'dictionary/ui/editor/WordReferencesInput'
import {
  cslDataFactory,
  referenceDtoFactory,
} from 'test-support/bibliography-fixtures'
import createReference from 'bibliography/application/createReference'

const document = cslDataFactory.build()
const references = [
  referenceDtoFactory.build({}, { associations: { document } }),
]

test('toReferenceDto keeps the bibliography document', () => {
  expect(toReferenceDto(createReference(references[0]))).toEqual({
    ...references[0],
    document: expect.objectContaining({ id: document.id }),
  })
})

test('deletes a reference', () => {
  const onChange = jest.fn()
  render(
    <WordReferencesInput
      value={references}
      onChange={onChange}
      searchBibliography={jest.fn()}
    />,
  )

  clickNth(screen, 'Delete Reference')

  expect(onChange).toHaveBeenCalledWith([])
})

describe('keepGroups', () => {
  const [first, second, third] = referenceDtoFactory
    .buildList(3)
    .map((reference, index) => ({ ...reference, group: `Group ${index}` }))
  const withoutGroup = (reference: typeof first) => _.omit(reference, 'group')

  test('keeps the groups when a reference is deleted or edited', () => {
    expect(
      keepGroups(
        [withoutGroup(first), { ...withoutGroup(third), pages: 'new' }],
        [first, second, third],
      ),
    ).toEqual([first, { ...third, pages: 'new' }])
  })

  test('tells apart references to the same work', () => {
    const other = { ...first, pages: 'other', group: 'Other group' }
    expect(keepGroups([withoutGroup(other)], [first, other])).toEqual([other])
  })

  test('gives a new reference no group', () => {
    expect(keepGroups([withoutGroup(second)], [first])).toEqual([
      withoutGroup(second),
    ])
  })
})
