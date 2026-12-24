import {
  archibabUrl,
  dalUrl,
  dapcaUrl,
  ladUrl,
  oraccUrl,
} from 'dictionary/domain/corpusLinks'

test('dapcaUrl encodes the eBL id', () => {
  expect(dapcaUrl('baqāru I')).toEqual(
    'https://dapca.cnr.it/lemma/ebl/baq%C4%81ru%20I',
  )
})

test('archibabUrl searches the lemma', () => {
  expect(archibabUrl({ lemma: 'šakānum', meaning: 'placer' })).toEqual(
    'https://archibab.fr/textes?lems=%C5%A1ak%C4%81num',
  )
})

test('oraccUrl opens the neo glossary article', () => {
  expect(
    oraccUrl({ id: 'x0013512', citationForm: 'šarru', guideWord: 'king' }),
  ).toEqual(
    'https://oracc.museum.upenn.edu/search/search-results/%C5%A1arru?proj=neo&ga_lang=akk&ga_isid=x0013512',
  )
})

test('dalUrl links the DAL record', () => {
  expect(dalUrl('P0344')).toEqual('https://dnms.org/dal/p#P0344')
})

test('ladUrl links the LAD entry', () => {
  expect(ladUrl('LAD010163')).toEqual(
    'https://lad.saw-leipzig.de/entry/LAD010163',
  )
})
