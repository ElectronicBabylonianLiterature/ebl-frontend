import {
  getHeadCuneiform,
  getKeyRenderingSpellings,
} from 'sumerian-dictionary/domain/sumerianRendering'
import { renderingFactory } from 'test-support/sumerian-dictionary-fixtures'

describe('getKeyRenderingSpellings', () => {
  it('lists each key spelling once, in order', () => {
    const renderings = [
      renderingFactory.build({ spelling: 'lugal', kind: 'key' }),
      renderingFactory.build({ spelling: 'lu-gal', kind: 'variant' }),
      renderingFactory.build({ spelling: 'lugal', kind: 'key' }),
      renderingFactory.build({ spelling: 'lugal₂', kind: 'key' }),
    ]
    expect(getKeyRenderingSpellings(renderings)).toEqual(['lugal', 'lugal₂'])
  })
})

describe('getHeadCuneiform', () => {
  const lak225 = renderingFactory.build({
    kind: 'form',
    source: 'epsd2',
    spelling: 'LAK225',
    cuneiform: ['𒓺'],
    knownWrongCharacters: ['LAK225'],
  })

  it('uses the first complete key rendering with its warnings', () => {
    const renderings = [
      renderingFactory.build({ kind: 'key', complete: false }),
      renderingFactory.build({
        kind: 'key',
        cuneiform: ['𒈗', '𒈗𒈗'],
        knownWrongCharacters: ['LUGAL'],
      }),
      lak225,
    ]
    expect(getHeadCuneiform({ renderings, citationForm: 'LAK225' })).toEqual({
      complete: '𒈗',
      partial: [],
      knownWrongCharacters: ['LUGAL'],
    })
  })

  it('falls back to the complete ePSD2 form equal to the citation form', () => {
    expect(
      getHeadCuneiform({ renderings: [lak225], citationForm: 'LAK225' }),
    ).toEqual({ complete: '𒓺', partial: [], knownWrongCharacters: ['LAK225'] })
  })

  it('is empty when the ePSD2 form is only partial', () => {
    const partial = renderingFactory.build({
      kind: 'form',
      source: 'epsd2',
      spelling: 'lugal',
      complete: false,
      cuneiform: ['𒈗?'],
    })
    expect(
      getHeadCuneiform({ renderings: [partial], citationForm: 'lugal' }),
    ).toEqual({ complete: '', partial: [], knownWrongCharacters: [] })
  })
})
