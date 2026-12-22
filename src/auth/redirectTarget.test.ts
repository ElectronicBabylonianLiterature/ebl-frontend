import { getCurrentTarget, toSameOriginTarget } from 'auth/redirectTarget'

const origin = window.location.origin

afterEach(() => window.history.replaceState({}, '', '/'))

test('reads the path, query and hash of the current page', () => {
  window.history.replaceState(
    {},
    '',
    '/tools/sumerian-dictionary?query=lugal&source=any#signs-base',
  )
  expect(getCurrentTarget()).toEqual(
    '/tools/sumerian-dictionary?query=lugal&source=any#signs-base',
  )
})

test.each([
  [
    '/tools/sumerian-dictionary?query=lugal#signs-base',
    '/tools/sumerian-dictionary?query=lugal#signs-base',
  ],
  [`${origin}/tools?x=1#y`, '/tools?x=1#y'],
  ['https://example.com/tools', '/'],
  ['//example.com/tools', '/'],
  [undefined, '/'],
  ['', '/'],
])('returns to %s as %s', (target, expected) => {
  expect(toSameOriginTarget(target)).toEqual(expected)
})
