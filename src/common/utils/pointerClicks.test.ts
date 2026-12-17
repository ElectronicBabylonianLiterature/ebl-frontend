import { hasModifierKey, isPlainLeftClick } from 'common/utils/pointerClicks'

const plain = {
  button: 0,
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
}

it('treats an unmodified primary click as plain', () => {
  expect(hasModifierKey(plain)).toBe(false)
  expect(isPlainLeftClick(plain)).toBe(true)
})

it.each(['altKey', 'ctrlKey', 'metaKey', 'shiftKey'])(
  'treats a click with %s as modified',
  (modifier) => {
    const click = { ...plain, [modifier]: true }
    expect(hasModifierKey(click)).toBe(true)
    expect(isPlainLeftClick(click)).toBe(false)
  },
)

it('does not treat a middle click as plain', () => {
  expect(isPlainLeftClick({ ...plain, button: 1 })).toBe(false)
})
