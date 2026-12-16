import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { render, RenderResult, screen } from '@testing-library/react'
import SignsSearchForm from 'signs/ui/search/SignsSearchForm'
import { SignQuery } from 'signs/domain/Sign'

export const queryButton = (): HTMLElement =>
  screen.getByRole('button', { name: 'Query' })
export const catalogueButton = (): HTMLElement =>
  screen.getByRole('button', { name: 'Query catalogue' })
export const catalogueSelect = (): HTMLElement =>
  screen.getByRole('combobox', { name: 'Catalogue' })
export const catalogueNumber = (): HTMLElement =>
  screen.getByRole('textbox', { name: 'Catalogue number' })

export function renderSignsSearchForm(
  signQuery: Partial<SignQuery> = {},
  sign: string | undefined = undefined,
): RenderResult {
  const signQueryDefault: Partial<SignQuery> = {
    value: undefined,
    subIndex: undefined,
    listsName: undefined,
    listsNumber: undefined,
    isIncludeHomophones: undefined,
    isComposite: undefined,
    ...signQuery,
  }
  return render(
    <MemoryRouter>
      <SignsSearchForm sign={sign} signQuery={signQueryDefault} />
    </MemoryRouter>,
  )
}
