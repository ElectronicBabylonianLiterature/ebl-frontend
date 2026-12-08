import { renderHook, screen } from '@testing-library/react'
import useCitationFocus, {
  mesZlRootClass,
} from 'signs/ui/display/useCitationFocus'

function mesZlRoot(): HTMLElement {
  const root = document.createElement('div')
  root.className = mesZlRootClass
  root.innerHTML =
    '<article class="MesZl MesZl--kap3"><a class="MesZl__reference" href="/tools/signs?listsName=MZL&amp;listsNumber=117">n117</a></article>'
  document.body.appendChild(root)
  return root
}

afterEach(() => {
  document.body.innerHTML = ''
})

it('focuses a citation that is already shown', () => {
  const root = mesZlRoot()
  renderHook(() =>
    useCitationFocus(
      root,
      {
        chapter: 'kap3',
        index: 0,
        href: '/tools/signs?listsName=MZL&listsNumber=117',
      },
      'key',
    ),
  )
  expect(screen.getByRole('link', { name: 'n117' })).toHaveFocus()
})

it('does not focus a different citation at the same place', () => {
  const root = mesZlRoot()
  renderHook(() =>
    useCitationFocus(
      root,
      {
        chapter: 'kap2',
        index: 0,
        href: '/tools/signs?listsName=MZL&listsNumber=117',
      },
      'key',
    ),
  )
  expect(screen.getByRole('link', { name: 'n117' })).not.toHaveFocus()
})
