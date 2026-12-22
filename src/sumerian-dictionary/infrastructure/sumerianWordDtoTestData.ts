import {
  SumerianWordDto,
  SumerianWordSummaryDto,
} from 'sumerian-dictionary/infrastructure/sumerianWordDto'

const link = { id: 'o0029228', citationForm: 'gub' }

const sarPosition = {
  reading: 'sar',
  kind: 'sign',
  candidates: [{ name: 'SAR', utf8: '𒊬', signList: 'ebl' }],
} as const

const fullSarPosition = {
  ...sarPosition,
  candidates: [
    {
      ...sarPosition.candidates[0],
      characterList: 'ogsl',
      knownWrongCharacter: true,
      formOf: ['NU₁₁'],
      listNumber: { list: 'MZL', number: '757' },
    },
  ],
  determinative: true,
  optional: true,
  gloss: true,
  printed: '(s)ar',
} as const

export const minimalWordDto: SumerianWordDto = {
  _id: 'sux-006390',
  citationForm: '{ĝeš}sar',
  lemma: ['{ĝeš}sar'],
  homonym: '',
  guideWord: '',
  pos: '',
  attingerPos: 'N',
  language: 'SUMERIAN',
  uncertain: false,
  stems: [],
  determinatives: ['ĝeš'],
  caseFrame: [],
  emesal: [],
  attingerSenses: [{ meaning: 'jardin', lang: 'fr', entryId: 'att-1' }],
  epsd2Senses: [],
  attingerForms: [
    { spelling: 'sar', nonStandard: true, attestations: 'ELA 12' },
  ],
  epsd2Forms: [
    { spelling: 'sar', count: 2, percent: 50 },
    {
      spelling: 'sar-ra',
      count: 2,
      percent: 50,
      tags: [{ form: 'sar-ra\\eL', count: 2, codes: [{ code: 'eL' }] }],
    },
  ],
  attingerKeyRenderings: [
    {
      spelling: 'sar',
      cuneiform: ['𒊬'],
      complete: true,
      signs: [sarPosition],
    },
  ],
  attingerVariantRenderings: [],
  epsd2BaseRenderings: [],
  epsd2FormRenderings: [],
  head: null,
  compounds: [],
  nameCompounds: [],
  crossReferences: [
    {
      relation: 'see',
      target: 'gub',
      method: 'exact',
      targets: [link],
      nameTargets: [],
    },
  ],
  aliases: [
    {
      form: 'ĝešsar',
      relation: 'equals',
      entryId: 'att-2',
      method: 'exact',
      source: 'attinger',
    },
  ],
  akkadianEquivalents: [{ wordId: 'kirû I', source: 'borger' }],
  citations: [{ work: 'ELA' }],
  attestation: {},
  sources: {},
  match: {
    tier: 'attinger-only',
    method: 'none',
    spelling: '',
    candidateCount: 0,
    curated: false,
  },
}

export const fullWordDto: SumerianWordDto = {
  ...minimalWordDto,
  atf: '{ŋeš}sar',
  truncated: true,
  head: { ...link, homonym: 'I', guideWord: 'stand' },
  epsd2Forms: [
    {
      spelling: 'sar',
      count: 2,
      percent: 100,
      tags: [
        {
          form: 'sar\\abs',
          count: 2,
          codes: [{ code: 'abs', meaning: 'absolutive', label: 'absolutive' }],
        },
      ],
    },
  ],
  attingerKeyRenderings: [
    {
      ...minimalWordDto.attingerKeyRenderings[0],
      unrendered: [{ token: 'n', reason: 'noCharacter' }],
      signLists: ['ebl'],
      knownWrongCharacters: ['𒊬'],
      signs: [fullSarPosition],
    },
  ],
  attingerVariantRenderings: [
    {
      ...minimalWordDto.attingerKeyRenderings[0],
      printed: '˹sar˺',
    },
  ],
  epsd2BaseRenderings: [
    {
      spelling: 'a₂ %sux:sar',
      cuneiform: ['𒀉𒊬'],
      complete: true,
      signs: [sarPosition],
      doubtful: true,
    },
  ],
  epsd2FormRenderings: [{ spelling: 'sar₂', cuneiform: [''], complete: false }],
  crossReferences: [
    {
      ...minimalWordDto.crossReferences[0],
      targets: [{ ...link, homonym: '', guideWord: 'stand' }],
      ambiguous: true,
    },
  ],
  aliases: [
    { ...minimalWordDto.aliases[0], meanings: ['orchard'], uncertain: true },
  ],
  akkadianEquivalents: [
    { wordId: 'kirû I', source: 'borger', indexNumbers: 'L118' },
  ],
  citations: [
    { work: 'ELA', passage: '12', etcsl: '1.8.2.3', compositionId: 'c-1' },
  ],
  attestation: {
    count: 12,
    periods: [{ name: 'Ur III', epsd2: ['Ur III'], ebl: true }],
  },
  sources: {
    attinger: {
      entryId: 'att-1',
      node: 'n1',
      letter: 'S',
      depth: 0,
      partOfSpeech: 'N',
      headword: {
        text: 'ĝeš-sar',
        display: '{ĝeš}sar',
        marks: [{ start: 0, end: 3, style: 'sup' }],
      },
    },
    epsd2: { oid: 'o1', headword: 'kiri[garden]N', builds: ['package'] },
  },
  match: {
    ...minimalWordDto.match,
    curatedOid: 'o1',
    curatedStatus: 'accepted',
    oidStatus: 'held',
    review: ['homonym'],
  },
}

export const summaryDto: SumerianWordSummaryDto = {
  _id: 'o0033341',
  citationForm: 'lugal',
  homonym: '',
  guideWord: 'king',
  pos: 'N',
  attingerPos: 'N',
  language: 'SUMERIAN',
  cuneiform: '𒈗',
  frenchSenses: ['roi'],
  englishSenses: ['king'],
  hasAttinger: true,
  hasEpsd2: true,
  epsd2FormCount: 12,
  akkadianCount: 1,
  citationCount: 3,
  compoundCount: 4,
  crossReferenceCount: 0,
  hasEmesal: false,
  attestationCount: 900,
}
