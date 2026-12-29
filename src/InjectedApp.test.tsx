import React from 'react'
import { screen } from '@testing-library/react'
import { eblNameProperty } from 'auth/Auth'
import FragmentService from 'fragmentarium/application/FragmentService'
import TextService from 'corpus/application/TextService'
import {
  cacheScopeResolverOf,
  mockAuthService,
  renderInjectedApp,
  resetAppMocks,
} from 'injectedApp.testSupport'

jest.mock('App', () => {
  return function MockApp() {
    return <div data-testid="app">App</div>
  }
})

jest.mock('http/ApiClient')
jest.mock('dictionary/infrastructure/WordRepository')
jest.mock('fragmentarium/infrastructure/FragmentRepository')
jest.mock('fragmentarium/infrastructure/ImageRepository')
jest.mock('bibliography/infrastructure/BibliographyRepository')
jest.mock('fragmentarium/application/FragmentService')
jest.mock('dictionary/application/WordService')
jest.mock('bibliography/application/BibliographyService')
jest.mock('corpus/application/TextService')
jest.mock('fragmentarium/application/FragmentSearchService')
jest.mock('signs/application/SignService')
jest.mock('signs/infrastructure/SignRepository')
jest.mock('afo-register/infrastructure/AfoRegisterRepository')
jest.mock('markup/application/MarkupService')
jest.mock('afo-register/application/AfoRegisterService')
jest.mock('fragmentarium/application/FindspotService')
jest.mock('fragmentarium/infrastructure/FindspotRepository')
jest.mock('dossiers/application/DossiersService')
jest.mock('dossiers/infrastructure/DossiersRepository')

function getCacheScopeResolverFromFragmentServiceConstructor(): () => string {
  return cacheScopeResolverOf(FragmentService, 4)
}

beforeEach(resetAppMocks)

describe('InjectedApp', () => {
  test('renders App component', () => {
    renderInjectedApp()
    expect(screen.getByTestId('app')).toBeInTheDocument()
  })

  test('leaves reference data to the pages that request it', () => {
    renderInjectedApp()
    const [fragments] = (
      FragmentService as jest.MockedClass<typeof FragmentService>
    ).mock.instances
    const [texts] = (TextService as jest.MockedClass<typeof TextService>).mock
      .instances
    expect(fragments.fetchProvenances).not.toHaveBeenCalled()
    expect(texts.list).not.toHaveBeenCalled()
    expect(fragments.fetchGenres).not.toHaveBeenCalled()
  })

  test('uses guest cache scope when user is not authenticated', () => {
    mockAuthService.isAuthenticated.mockReturnValue(false)

    renderInjectedApp()

    const getCacheScope = getCacheScopeResolverFromFragmentServiceConstructor()

    expect(getCacheScope()).toBe('guest')
  })

  test('uses subject cache scope as primary identity for authenticated users', () => {
    mockAuthService.isAuthenticated.mockReturnValue(true)
    mockAuthService.getUser.mockReturnValue({
      [eblNameProperty]: '  user-a  ',
      name: 'name-a',
      sub: 'auth0|subject-a',
    })

    renderInjectedApp()

    const getCacheScope = getCacheScopeResolverFromFragmentServiceConstructor()

    expect(getCacheScope()).toBe('authenticated:auth0|subject-a')
  })

  test('uses subject cache scope when profile names are empty', () => {
    mockAuthService.isAuthenticated.mockReturnValue(true)
    mockAuthService.getUser.mockReturnValue({
      [eblNameProperty]: '  ',
      name: ' ',
      sub: 'auth0|subject-b',
    })

    renderInjectedApp()

    const getCacheScope = getCacheScopeResolverFromFragmentServiceConstructor()

    expect(getCacheScope()).toBe('authenticated:auth0|subject-b')
  })

  test('uses uncacheable authenticated scope when no identifier is available', () => {
    mockAuthService.isAuthenticated.mockReturnValue(true)
    mockAuthService.getUser.mockReturnValue({
      [eblNameProperty]: ' ',
      name: '',
      sub: ' ',
    })

    renderInjectedApp()

    const getCacheScope = getCacheScopeResolverFromFragmentServiceConstructor()

    const firstScope = getCacheScope()
    const secondScope = getCacheScope()

    expect(firstScope).toMatch(/^authenticated:uncacheable-session:/)
    expect(secondScope).toMatch(/^authenticated:uncacheable-session:/)
    expect(firstScope).not.toEqual(secondScope)
  })

  test('uses uncacheable authenticated scope when user lookup throws', () => {
    mockAuthService.isAuthenticated.mockReturnValue(true)
    mockAuthService.getUser.mockImplementation(() => {
      throw new Error('lookup failed')
    })

    renderInjectedApp()

    const getCacheScope = getCacheScopeResolverFromFragmentServiceConstructor()

    const firstScope = getCacheScope()
    const secondScope = getCacheScope()

    expect(firstScope).toMatch(/^authenticated:uncacheable-session:/)
    expect(secondScope).toMatch(/^authenticated:uncacheable-session:/)
    expect(firstScope).not.toEqual(secondScope)
  })

  test('isolates cache scope when authenticated user changes', () => {
    mockAuthService.isAuthenticated.mockReturnValue(true)
    mockAuthService.getUser.mockReturnValue({
      sub: 'auth0|subject-a',
    })

    renderInjectedApp()

    const getCacheScope = getCacheScopeResolverFromFragmentServiceConstructor()

    expect(getCacheScope()).toBe('authenticated:auth0|subject-a')
    mockAuthService.getUser.mockReturnValue({
      sub: 'auth0|subject-b',
    })

    expect(getCacheScope()).toBe('authenticated:auth0|subject-b')
  })
})
