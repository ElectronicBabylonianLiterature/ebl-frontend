import parseWordQuery from 'dictionary/application/parseWordQuery'

it.each([
  ['', {}],
  ['?word', {}],
  ['?word=&meaning&vowelClass=&source&pos=', {}],
  ['?word=šarru&root=šrr', { word: 'šarru', root: 'šrr' }],
  ['?word=a&word=b', { word: 'a' }],
  ['?pattern=pars&ending=%C5%ABt', { pattern: 'pars', ending: 'ūt' }],
  ['?vowelClass=a%2Fu&source=SAD', { vowelClass: ['a/u'], source: ['SAD'] }],
  ['?pos=N&pos=PROPER_NOUN&pos=XYZ', { pos: ['N', 'PROPER_NOUN'] }],
  [
    '?origin=CDA&origin=CDA_ADDENDA&origin=SAD&word=a',
    { source: ['CDA', 'SAD'], word: 'a' },
  ],
  ['?period=Ebla&period=OB&period=X', { period: ['Ebla', 'OB'] }],
  ['?source=unknown&word=a', { word: 'a' }],
  ['?meaning=king&unknown=1', { meaning: 'king' }],
])('parses %p', (search, expected) => {
  expect(parseWordQuery(search)).toEqual(expected)
})
