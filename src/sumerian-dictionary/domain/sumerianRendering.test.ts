import {
  getPartialPieces,
  getSpellingCuneiform,
} from 'sumerian-dictionary/domain/sumerianRendering'
import { renderingFactory } from 'test-support/sumerian-dictionary-fixtures'

describe('getPartialPieces', () => {
  it('puts each unrendered token back where its mark stood', () => {
    const rendering = renderingFactory.build({
      cuneiform: ['𒀊𒋛?'],
      complete: false,
      unrendered: [{ token: 'N', reason: 'noCharacter' }],
    })
    expect(getPartialPieces(rendering)).toEqual([
      { kind: 'sign', value: '𒀊𒋛' },
      { kind: 'missing', value: 'n', reason: 'noCharacter' },
    ])
  })

  it('keeps repeated tokens, one per mark, in order', () => {
    const rendering = renderingFactory.build({
      spelling: '{+x-x}igi',
      cuneiform: ['XX𒅆'],
      complete: false,
      unrendered: [
        { token: 'x', reason: 'unread' },
        { token: 'x', reason: 'unread' },
      ],
    })
    expect(getPartialPieces(rendering)).toEqual([
      { kind: 'missing', value: 'x', reason: 'unread' },
      { kind: 'missing', value: 'x', reason: 'unread' },
      { kind: 'sign', value: '𒅆' },
    ])
  })

  it('places repeated tokens between signs', () => {
    const rendering = renderingFactory.build({
      spelling: 'igi n lal n ĝal₂',
      cuneiform: ['𒅆X𒇲X𒅅'],
      complete: false,
      unrendered: [
        { token: 'N', reason: 'noCharacter' },
        { token: 'N', reason: 'noCharacter' },
      ],
    })
    expect(getPartialPieces(rendering)).toEqual([
      { kind: 'sign', value: '𒅆' },
      { kind: 'missing', value: 'n', reason: 'noCharacter' },
      { kind: 'sign', value: '𒇲' },
      { kind: 'missing', value: 'n', reason: 'noCharacter' },
      { kind: 'sign', value: '𒅅' },
    ])
  })

  it('keeps a longer token without a character as written', () => {
    const rendering = renderingFactory.build({
      cuneiform: ['X𒀊'],
      complete: false,
      unrendered: [{ token: 'gap', reason: 'gap' }],
    })
    expect(getPartialPieces(rendering)).toEqual([
      { kind: 'missing', value: 'gap', reason: 'gap' },
      { kind: 'sign', value: '𒀊' },
    ])
  })

  it('appends each token after the signs when marks and tokens disagree', () => {
    const rendering = renderingFactory.build({
      cuneiform: ['𒀊??'],
      complete: false,
      unrendered: [
        { token: 'ŋa₂', reason: 'unresolved' },
        { token: '', reason: 'gap' },
      ],
    })
    expect(getPartialPieces(rendering)).toEqual([
      { kind: 'sign', value: '𒀊' },
      { kind: 'missing', value: 'ŋa₂', reason: 'unresolved' },
    ])
  })

  it('shows only the signs when no token is named', () => {
    const rendering = renderingFactory.build({
      cuneiform: ['𒀊?'],
      complete: false,
      unrendered: [],
    })
    expect(getPartialPieces(rendering)).toEqual([{ kind: 'sign', value: '𒀊' }])
  })

  it.each([[[]], [['??']]])(
    'returns null without any sign (%j)',
    (cuneiform) => {
      const rendering = renderingFactory.build({ cuneiform, complete: false })
      expect(getPartialPieces(rendering)).toBeNull()
    },
  )
})

describe('getSpellingCuneiform', () => {
  it('joins the first sign sequence of each distinct complete rendering', () => {
    const renderings = [
      renderingFactory.build({ spelling: 'lu-ga-al', cuneiform: ['𒇻𒂵𒀠'] }),
      renderingFactory.build({
        spelling: 'lu-ga-al',
        cuneiform: ['𒇽𒂵𒀠', '𒇽𒂵𒀠𒀠'],
        knownWrongCharacters: ['𒀠'],
      }),
      renderingFactory.build({ spelling: 'lu-ga-al', cuneiform: ['𒇻𒂵𒀠'] }),
      renderingFactory.build({ spelling: 'lu-ga-al', source: 'epsd2' }),
    ]
    expect(
      getSpellingCuneiform(renderings, {
        source: 'attinger',
        kind: 'key',
        spelling: ' lu-ga-al ',
      }),
    ).toEqual({
      complete: '𒇻𒂵𒀠 / 𒇽𒂵𒀠',
      partial: [],
      knownWrongCharacters: ['𒀠'],
    })
  })

  describe('keeps citation forms and variant spellings apart (sux-004613)', () => {
    const renderings = [
      renderingFactory.build({
        kind: 'key',
        spelling: '{ma₂}maru',
        cuneiform: ['𒈣𒋽', '𒈣𒌉'],
      }),
      renderingFactory.build({
        kind: 'variant',
        spelling: 'maru',
        printed: '{ma₂}maru',
        cuneiform: ['𒋽', '𒌉'],
        knownWrongCharacters: ['TE@g'],
      }),
      renderingFactory.build({
        kind: 'base',
        source: 'epsd2',
        spelling: '{ma₂}maru',
        cuneiform: ['𒈣'],
      }),
    ]

    it.each([
      ['key', '{ma₂}maru', '𒈣𒋽', []],
      ['variant', '{ma₂}maru', '𒋽', ['TE@g']],
      ['variant', 'maru', '𒋽', ['TE@g']],
      ['key', 'maru', '', []],
    ] as const)(
      '%s %s shows %s',
      (kind, spelling, complete, knownWrongCharacters) => {
        expect(
          getSpellingCuneiform(renderings, {
            source: 'attinger',
            kind,
            spelling,
          }),
        ).toEqual({ complete, partial: [], knownWrongCharacters })
      },
    )

    it('never matches a base', () => {
      expect(
        getSpellingCuneiform(renderings, {
          source: 'epsd2',
          kind: 'form',
          spelling: '{ma₂}maru',
        }).complete,
      ).toEqual('')
    })
  })

  it('falls back to the first incomplete rendering that shows a sign', () => {
    const renderings = [
      renderingFactory.build({
        spelling: 'ab-si-n',
        complete: false,
        cuneiform: ['??'],
      }),
      renderingFactory.build({
        spelling: 'ab-si-n',
        complete: true,
        cuneiform: [''],
      }),
      renderingFactory.build({
        spelling: 'ab-si-n',
        complete: false,
        cuneiform: ['𒀊𒋛?'],
        unrendered: [{ token: 'n', reason: 'noCharacter' }],
        knownWrongCharacters: ['𒋛'],
      }),
    ]
    expect(
      getSpellingCuneiform(renderings, {
        source: 'attinger',
        kind: 'key',
        spelling: 'ab-si-n',
      }),
    ).toEqual({
      complete: '',
      partial: [
        { kind: 'sign', value: '𒀊𒋛' },
        { kind: 'missing', value: 'n', reason: 'noCharacter' },
      ],
      knownWrongCharacters: ['𒋛'],
    })
  })

  it('is empty when nothing renders the spelling', () => {
    expect(
      getSpellingCuneiform([], {
        source: 'epsd2',
        kind: 'form',
        spelling: 'lugal',
      }),
    ).toEqual({ complete: '', partial: [], knownWrongCharacters: [] })
  })
})
