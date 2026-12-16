import { Cite } from 'bibliography/domain/cslFormatter'

test('formats scholarly citations before the free-form importer loads', () => {
  const citation = new Cite({
    id: 'fixture',
    type: 'book',
    title: 'šarru',
    issued: { 'date-parts': [[2020]] },
  })

  expect(citation.data[0].title).toBe('šarru')
  expect(citation.format('bibliography', { format: 'html' })).toContain('šarru')
  expect(citation.format('bibtex')).toContain('title = {{\\v s}arru}')
  expect(citation.format('ris')).toContain('TI  - šarru')
})
