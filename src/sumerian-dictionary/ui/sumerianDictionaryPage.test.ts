import {
  kindOptions,
  sourceOptions,
  getSumerianSearchUrl,
  getSumerianWordPageUrl,
  parseSumerianSearch,
} from 'sumerian-dictionary/ui/sumerianDictionaryPage'

it('builds the entry url', () => {
  expect(getSumerianWordPageUrl('sux-006390')).toEqual(
    '/tools/sumerian-dictionary/sux-006390',
  )
})

describe('parseSumerianSearch', () => {
  it('reads query, kind and source', () => {
    expect(parseSumerianSearch('?query=lugal&kind=names&source=epsd2')).toEqual(
      { query: 'lugal', kind: 'names', source: 'epsd2' },
    )
  })

  it('falls back to the defaults for missing or unknown values', () => {
    expect(
      parseSumerianSearch('?query=a&query=b&kind=verbs&source=borger'),
    ).toEqual({ query: '', kind: 'words', source: 'attinger' })
  })

  it.each([
    ['szu', 'šu'],
    ['dug4', 'dug₄'],
    ['  lugal  ', 'lugal'],
  ])(
    'normalises the query %s in the URL as the form does: %s',
    (query, normalised) => {
      expect(parseSumerianSearch(`?query=${query}`).query).toEqual(normalised)
    },
  )

  it('keeps All and Any source when the URL names them', () => {
    expect(parseSumerianSearch('?query=lugal&kind=all&source=any')).toEqual({
      query: 'lugal',
      kind: 'all',
      source: 'any',
    })
  })
})

describe('getSumerianSearchUrl', () => {
  it('leaves out defaults', () => {
    expect(
      getSumerianSearchUrl({ query: '', kind: 'words', source: 'attinger' }),
    ).toEqual('/tools/sumerian-dictionary')
  })

  it('writes every chosen value', () => {
    expect(
      getSumerianSearchUrl({
        query: 'dug₄',
        kind: 'all',
        source: 'any',
      }),
    ).toEqual(
      '/tools/sumerian-dictionary?kind=all&query=dug%E2%82%84&source=any',
    )
  })
})

describe('search options', () => {
  it.each(kindOptions.map(([kind]) => kind))(
    'keeps the kind %s through a URL round trip',
    (kind) => {
      const url = getSumerianSearchUrl({ query: 'lugal', kind, source: 'any' })
      expect(parseSumerianSearch(url.split('?')[1]).kind).toEqual(kind)
    },
  )

  it.each(sourceOptions.map(([source]) => source))(
    'keeps the source %s through a URL round trip',
    (source) => {
      const url = getSumerianSearchUrl({ query: 'lugal', kind: 'all', source })
      expect(parseSumerianSearch(url.split('?')[1]).source).toEqual(source)
    },
  )
})
