import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import WordDownloadButton from 'common/ui/WordDownloadButton'
import { waitForSpinnerToBeRemoved } from 'test-support/waitForSpinnerToBeRemoved'
import { Document, Packer } from 'docx'
import { saveAs } from 'file-saver'

jest.mock('file-saver', () => ({ saveAs: jest.fn() }))

const getWordDoc = jest.fn()
const loadWordExport = jest.fn()
const children = <span>Download as Word</span>

beforeEach(() => {
  ;(saveAs as jest.Mock).mockClear()
  getWordDoc.mockReset()
  loadWordExport.mockReset().mockResolvedValue(getWordDoc)
})

async function setup() {
  render(
    <WordDownloadButton
      baseFileName={'filename'}
      loadWordExport={loadWordExport}
    >
      {children}
    </WordDownloadButton>,
  )
  const docxPromise = Promise.resolve(new Document())
  getWordDoc.mockImplementationOnce(() => docxPromise)
  fireEvent.click(screen.getByRole('button'))
  await waitForSpinnerToBeRemoved(screen)
}

it('Shows children', async () => {
  await setup()
  expect(screen.getByText('Download as Word')).toBeInTheDocument()
})

it('Calls get method', async () => {
  await setup()
  expect(getWordDoc).toHaveBeenCalled()
})

it('Saves the generated document', async () => {
  await setup()
  expect(saveAs).toHaveBeenCalledTimes(1)
})

it('skips generation when unmounted while loading Word dependencies', async () => {
  let finishLoading = (): void => undefined
  const loading = new Promise((resolve) => {
    finishLoading = () => resolve(getWordDoc)
  })
  loadWordExport.mockReturnValueOnce(loading)
  const { unmount } = render(
    <WordDownloadButton
      baseFileName={'filename'}
      loadWordExport={loadWordExport}
    >
      {children}
    </WordDownloadButton>,
  )
  fireEvent.click(screen.getByRole('button'))
  expect(loadWordExport).toHaveBeenCalledTimes(1)
  await Promise.all([import('jquery'), import('docx')])
  unmount()
  finishLoading()
  await loading
  await Promise.resolve()
  expect(getWordDoc).not.toHaveBeenCalled()
})

it('Does not save the document when the component unmounts first', async () => {
  const pack = jest.spyOn(Packer, 'toBlob')
  let resolveDoc: (doc: Document) => void = () => undefined
  getWordDoc.mockImplementationOnce(
    () =>
      new Promise<Document>((resolve) => {
        resolveDoc = resolve
      }),
  )
  const { unmount } = render(
    <WordDownloadButton
      baseFileName={'filename'}
      loadWordExport={loadWordExport}
    >
      {children}
    </WordDownloadButton>,
  )
  fireEvent.click(screen.getByRole('button'))
  await waitFor(() => expect(getWordDoc).toHaveBeenCalled())
  const container = getWordDoc.mock.calls[0][0][0]
  unmount()
  expect(container).not.toBeInTheDocument()
  resolveDoc(new Document())
  await Promise.resolve()
  expect(pack).not.toHaveBeenCalled()
  pack.mockRestore()

  expect(saveAs).not.toHaveBeenCalled()
})

it('Ignores a generation failure after the component unmounts', async () => {
  let rejectDoc: (error: Error) => void = () => undefined
  const pending = new Promise<Document>((_resolve, reject) => {
    rejectDoc = reject
  })
  getWordDoc.mockImplementationOnce(() => pending)
  const { unmount } = render(
    <WordDownloadButton
      baseFileName={'filename'}
      loadWordExport={loadWordExport}
    >
      {children}
    </WordDownloadButton>,
  )
  fireEvent.click(screen.getByRole('button'))
  await waitFor(() => expect(getWordDoc).toHaveBeenCalled())
  unmount()
  rejectDoc(new Error('Generation failed'))

  await expect(pending).rejects.toThrow('Generation failed')
  expect(screen.queryByText('Generation failed')).not.toBeInTheDocument()
})

it('Shows an error and stops loading when the document cannot be generated', async () => {
  render(
    <WordDownloadButton
      baseFileName={'filename'}
      loadWordExport={loadWordExport}
    >
      {children}
    </WordDownloadButton>,
  )
  getWordDoc.mockImplementationOnce(() =>
    Promise.reject(new Error('Generation failed')),
  )
  fireEvent.click(screen.getByRole('button'))

  expect(await screen.findByText('Generation failed')).toBeInTheDocument()
  expect(screen.getByText('Download as Word')).toBeInTheDocument()
})
