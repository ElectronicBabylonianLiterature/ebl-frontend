import BibliographyService from 'bibliography/application/BibliographyService'
import BibliographyRepository from 'bibliography/infrastructure/BibliographyRepository'
import { createApiClientTestContext } from 'http/ApiClient.testSupport'
import SignRepository from 'signs/infrastructure/SignRepository'

test('an unresolved citation is quiet but a missing batch endpoint is reported', async () => {
  const { apiClient, errorReporter } = createApiClientTestContext()
  const bibliography = new BibliographyService(
    new BibliographyRepository(apiClient),
  )
  fetchMock.mockResponseOnce('[]').mockResponseOnce('', { status: 404 })
  await expect(bibliography.findManyById(['missing'])).resolves.toEqual(
    new Map(),
  )
  expect(errorReporter.captureException).not.toHaveBeenCalled()

  fetchMock.mockResponseOnce('', { status: 404 })
  await expect(bibliography.findManyById(['other'])).rejects.toMatchObject({
    status: 404,
  })
  expect(errorReporter.captureException).toHaveBeenCalledTimes(1)
})

test('the converter only opts out of 422 responses', async () => {
  const { apiClient, errorReporter } = createApiClientTestContext()
  const signs = new SignRepository(apiClient)
  fetchMock
    .mockResponseOnce('', { status: 422 })
    .mockResponseOnce('', { status: 503 })
  await expect(signs.getUnicodeFromAtf('invalid')).rejects.toMatchObject({
    status: 422,
  })
  expect(errorReporter.captureException).not.toHaveBeenCalled()
  await expect(signs.getUnicodeFromAtf('kur')).rejects.toMatchObject({
    status: 503,
  })
  expect(errorReporter.captureException).toHaveBeenCalledTimes(1)
})
