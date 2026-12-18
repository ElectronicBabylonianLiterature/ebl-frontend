import getSearchCacheScope from 'auth/searchCacheScope'
import MemorySession from 'auth/Session'
import React from 'react'
import { screen, waitFor } from '@testing-library/react'
import { eblNameProperty } from 'auth/Auth'
import FragmentService from 'fragmentarium/application/FragmentService'
import TextService from 'corpus/application/TextService'
import {
  cacheScopeResolverOf,
  mockAuthService,
  mockErrorReporter,
  renderInjectedApp,
  stubPrefetches,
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

beforeEach(stubPrefetches)

describe('InjectedApp', () => {
  test('renders App component', () => {
    renderInjectedApp()
    expect(screen.getByTestId('app')).toBeInTheDocument()
  })

  test('prefetches provenances on mount', async () => {
    renderInjectedApp()
    await waitFor(() => {
      expect(FragmentService.prototype.fetchProvenances).toHaveBeenCalled()
    })
  })

  test('prefetches text list on mount', async () => {
    renderInjectedApp()
    await waitFor(() => {
      expect(TextService.prototype.list).toHaveBeenCalled()
    })
  })

  test('prefetches genres on mount', async () => {
    renderInjectedApp()
    await waitFor(() => {
      expect(FragmentService.prototype.fetchGenres).toHaveBeenCalled()
    })
  })

  test('reports provenance prefetch error to errorReporter', async () => {
    const error = new Error('provenance error')
    FragmentService.prototype.fetchProvenances = jest
      .fn()
      .mockReturnValue(Promise.reject(error))

    renderInjectedApp()

    await waitFor(() => {
      expect(mockErrorReporter.captureException).toHaveBeenCalledWith(error)
    })
  })

  test('reports text list prefetch error to errorReporter', async () => {
    const error = new Error('list error')
    TextService.prototype.list = jest
      .fn()
      .mockReturnValue(Promise.reject(error))

    renderInjectedApp()

    await waitFor(() => {
      expect(mockErrorReporter.captureException).toHaveBeenCalledWith(error)
    })
  })

  test('reports genres prefetch error to errorReporter', async () => {
    const error = new Error('genres error')
    FragmentService.prototype.fetchGenres = jest
      .fn()
      .mockReturnValue(Promise.reject(error))

    renderInjectedApp()

    await waitFor(() => {
      expect(mockErrorReporter.captureException).toHaveBeenCalledWith(error)
    })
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

    expect(getCacheScope()).toBe('authenticated:["auth0|subject-a","guest",0]')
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

    expect(getCacheScope()).toBe('authenticated:["auth0|subject-b","guest",0]')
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
    expect(firstScope).toEqual(secondScope)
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
    expect(firstScope).toEqual(secondScope)
  })

  test('isolates cache scope when authenticated user changes', () => {
    mockAuthService.isAuthenticated.mockReturnValue(true)
    mockAuthService.getUser.mockReturnValue({
      sub: 'auth0|subject-a',
    })

    renderInjectedApp()

    const getCacheScope = getCacheScopeResolverFromFragmentServiceConstructor()

    expect(getCacheScope()).toBe('authenticated:["auth0|subject-a","guest",0]')
    mockAuthService.getUser.mockReturnValue({
      sub: 'auth0|subject-b',
    })

    expect(getCacheScope()).toBe('authenticated:["auth0|subject-b","guest",0]')
  })
})

test('permission changes invalidate a known subject and display names cannot identify a user', () => {
  mockAuthService.isAuthenticated.mockReturnValue(true)
  mockAuthService.getUser.mockReturnValue({ sub: 'researcher' })
  renderInjectedApp()
  const scope = getCacheScopeResolverFromFragmentServiceConstructor()
  const initial = scope()
  mockAuthService.getSession.mockReturnValueOnce(
    new MemorySession(['read:restricted']),
  )
  expect(scope()).not.toBe(initial)
  mockAuthService.getUser.mockReturnValue({ name: 'Shared display name' })
  expect(scope()).not.toBe(initial)
  expect(scope()).not.toBe(getSearchCacheScope({ ...mockAuthService }))
})
