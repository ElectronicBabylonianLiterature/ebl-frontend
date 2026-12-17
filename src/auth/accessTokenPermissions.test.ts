import MemorySession from 'auth/Session'
import {
  basicGuestPermissions,
  DecodedAccessToken,
  getAccessTokenPermissions,
} from 'auth/accessTokenPermissions'

const sumerianScope = 'read:sumerian-lex'

function token(overrides: Partial<DecodedAccessToken>): DecodedAccessToken {
  return { aud: 'ebl-backend', ...overrides }
}

function canReadSumerianWords(decoded: DecodedAccessToken): boolean {
  return new MemorySession(
    getAccessTokenPermissions(decoded),
  ).isAllowedToReadSumerianWords()
}

describe('getAccessTokenPermissions', () => {
  test.each([
    ['scope only', token({ scope: `openid ${sumerianScope}` }), true],
    ['permissions only', token({ permissions: [sumerianScope] }), true],
    [
      'an empty permission list and the scope',
      token({ permissions: [], scope: sumerianScope }),
      true,
    ],
    [
      'the permission list with a different scope',
      token({ permissions: [sumerianScope], scope: 'openid' }),
      true,
    ],
    [
      'a revoked permission',
      token({ permissions: [], scope: 'openid profile' }),
      false,
    ],
    ['a guest token', token({}), false],
  ])('reads the Sumerian dictionary from %s: %s', (_case, decoded, allowed) => {
    expect(canReadSumerianWords(decoded)).toBe(allowed)
  })

  test('merges both claims without duplicates', () => {
    expect(
      getAccessTokenPermissions(
        token({
          permissions: ['read:words', 'write:words'],
          scope: 'write:words write:bibliography',
        }),
      ),
    ).toEqual(['read:words', 'write:words', 'write:bibliography'])
  })

  test.each([
    ['missing', token({ permissions: null })],
    ['blank', token({ permissions: null, scope: '  ' })],
  ])('gives guest permissions when both claims are %s', (_case, decoded) => {
    expect(getAccessTokenPermissions(decoded)).toEqual(basicGuestPermissions)
  })
})
