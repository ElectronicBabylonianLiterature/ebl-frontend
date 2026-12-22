import {
  CompoundLinkDto,
  toCompoundLink,
} from 'sumerian-dictionary/infrastructure/sumerianCompoundDto'

const apiCompound: CompoundLinkDto = {
  id: 'sux-000011',
  citationForm: 'a gerin',
  rendering: {
    spelling: 'a gerin',
    cuneiform: ['𒀀𒆸'],
    complete: true,
    signLists: ['ebl'],
    parts: [
      { text: 'a', cuneiform: ['𒀀'] },
      { text: ' ', cuneiform: [] },
      { text: 'gerin', cuneiform: ['𒆸'] },
    ],
  },
  meanings: [
    {
      division: '',
      label: '',
      noteCalls: [],
      marks: [],
      groups: [
        {
          senses: [
            {
              number: 0,
              qualifier: '',
              gloss: 'eau pure',
              quoted: true,
              context: ' → (ge/ge₄)gerin(-na)',
              separator: '.',
              english: '',
              noteCalls: [],
              marks: [],
            },
          ],
          attestations: [],
        },
      ],
    },
  ],
}

describe('toCompoundLink', () => {
  it('keeps the meaning tree and rendering of an API compound', () => {
    expect(toCompoundLink(apiCompound)).toEqual({
      ...apiCompound,
      homonym: '',
      guideWord: '',
      rendering: {
        ...apiCompound.rendering,
        unrendered: [],
        knownWrongCharacters: [],
      },
    })
  })

  it('fills what an older API leaves out', () => {
    expect(
      toCompoundLink({
        id: 'o0029228',
        citationForm: 'gub',
        meanings: [
          {
            groups: [{ senses: [{ gloss: 'stehen' }], attestations: [{}] }, {}],
          },
          {},
        ],
        rendering: {
          spelling: 'gub',
          cuneiform: ['𒁺'],
          complete: true,
          parts: [{ text: 'gub' }],
        },
      }),
    ).toEqual({
      id: 'o0029228',
      citationForm: 'gub',
      homonym: '',
      guideWord: '',
      meanings: [
        {
          division: '',
          label: '',
          groups: [
            {
              senses: [
                {
                  number: 0,
                  qualifier: '',
                  gloss: 'stehen',
                  quoted: false,
                  context: '',
                  separator: '',
                  english: '',
                  noteCalls: [],
                  marks: [],
                },
              ],
              attestations: [
                {
                  context: '',
                  work: '',
                  passage: '',
                  comment: '',
                  separator: '',
                  edition: 'uncatalogued',
                  etcsl: '',
                  compositionId: '',
                  abbreviationId: '',
                  noteCalls: [],
                  marks: [],
                },
              ],
            },
            { senses: [], attestations: [] },
          ],
          noteCalls: [],
          marks: [],
        },
        { division: '', label: '', groups: [], noteCalls: [], marks: [] },
      ],
      rendering: {
        spelling: 'gub',
        cuneiform: ['𒁺'],
        complete: true,
        signLists: [],
        unrendered: [],
        knownWrongCharacters: [],
        parts: [{ text: 'gub', cuneiform: [] }],
      },
    })
  })

  it('reads a link without a meaning tree or rendering', () => {
    expect(toCompoundLink({ id: 'o1', citationForm: 'a' })).toMatchObject({
      meanings: [],
      rendering: null,
    })
  })
})
