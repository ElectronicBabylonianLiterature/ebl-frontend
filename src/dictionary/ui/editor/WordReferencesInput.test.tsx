import React from 'react'
import { render, screen } from '@testing-library/react'
import { clickNth } from 'test-support/utils'
import WordReferencesInput, {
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
