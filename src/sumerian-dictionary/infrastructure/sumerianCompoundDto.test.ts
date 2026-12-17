import { toCompoundLink } from 'sumerian-dictionary/infrastructure/sumerianCompoundDto'

const apiCompound = {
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
  it('keeps the meaning tree and rendering parts of an API compound', () => {
    expect(toCompoundLink(apiCompound)).toEqual({
      id: 'sux-000011',
      citationForm: 'a gerin',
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
                  gloss: 'eau pure',
                  english: '',
                  context: ' → (ge/ge₄)gerin(-na)',
                },
              ],
            },
          ],
        },
      ],
      renderingParts: [
        { text: 'a', cuneiform: ['𒀀'] },
        { text: ' ', cuneiform: [] },
        { text: 'gerin', cuneiform: ['𒆸'] },
      ],
    })
  })

  it('fills what an older API leaves out', () => {
    expect(
      toCompoundLink({
        id: 'o0029228',
        citationForm: 'gub',
        meanings: [{ groups: [{ senses: [{ gloss: 'stehen' }] }, {}] }, {}],
        rendering: null,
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
                  english: '',
                  context: '',
                },
              ],
            },
            { senses: [] },
          ],
        },
        { division: '', label: '', groups: [] },
      ],
      renderingParts: [],
    })
  })

  it('reads a link without a meaning tree or rendering', () => {
    expect(toCompoundLink({ id: 'o1', citationForm: 'a' })).toMatchObject({
      meanings: [],
      renderingParts: [],
    })
  })
})
