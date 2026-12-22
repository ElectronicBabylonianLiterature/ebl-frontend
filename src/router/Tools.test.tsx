import { screen } from '@testing-library/react'
import MemorySession, { guestSession } from 'auth/Session'
import { renderTools, type ToolsActiveTab } from 'router/Tools.testSupport'
import { expectToolsContentPagesMocked } from 'router/Tools.contentMocks.testSupport'

describe('Tools', () => {
  it('stubs every tools content page', expectToolsContentPagesMocked)

  it('renders tools introduction when no tab is selected', () => {
    renderTools()
    expect(screen.getByText('Welcome to eBL Tools')).toBeInTheDocument()
  })

  it('renders signs content', () => {
    renderTools('signs')
    expect(screen.getByText('Signs Mock')).toBeInTheDocument()
  })

  it('renders references content', () => {
    renderTools('references')
    expect(screen.getByText('Bibliography References Mock')).toBeInTheDocument()
  })

  it('renders afo-register content', () => {
    renderTools('afo-register')
    expect(screen.getByText('AfO-Register Mock')).toBeInTheDocument()
  })

  it('renders realia content', () => {
    renderTools('realia')
    expect(screen.getByText('Realia Mock')).toBeInTheDocument()
  })

  it('shows the Realia nav item when the session has the readRealia scope', () => {
    renderTools(undefined, new MemorySession(['read:realia']))
    expect(screen.getByRole('link', { name: 'Realia' })).toBeInTheDocument()
  })

  it('hides the Realia nav item when the session lacks the readRealia scope', () => {
    renderTools(undefined, guestSession)
    expect(
      screen.queryByRole('link', { name: 'Realia' }),
    ).not.toBeInTheDocument()
  })

  it('renders sumerian dictionary content', async () => {
    renderTools('sumerian-dictionary', new MemorySession(['read:sumerian-lex']))
    expect(
      await screen.findByText('Sumerian Dictionary Mock'),
    ).toBeInTheDocument()
  })

  it('shows the Sumerian Dictionary nav item with the read:sumerian-lex scope', () => {
    renderTools(undefined, new MemorySession(['read:sumerian-lex']))
    expect(
      screen.getByRole('link', { name: /Sumerian Dictionary/ }),
    ).toHaveAttribute('href', '/tools/sumerian-dictionary')
  })

  it('hides the Sumerian Dictionary nav item without the scope', () => {
    renderTools(undefined, new MemorySession(['read:realia']))
    expect(
      screen.queryByRole('link', { name: /Sumerian Dictionary/ }),
    ).not.toBeInTheDocument()
  })

  it('renders dossiers content', () => {
    renderTools('dossiers')
    expect(screen.getByText('Dossiers Mock')).toBeInTheDocument()
  })

  it('renders genres content', () => {
    renderTools('genres')
    expect(screen.getByText('Genres Mock')).toBeInTheDocument()
  })

  it('renders date converter content', () => {
    renderTools('date-converter')
    expect(screen.getByText('About Date Converter Mock')).toBeInTheDocument()
    expect(screen.getByText('Date Converter Form Mock')).toBeInTheDocument()
  })

  it('renders kings content', () => {
    renderTools('list-of-kings')
    expect(screen.getByText('Kings Mock')).toBeInTheDocument()
  })

  it('renders cuneiform converter content', () => {
    renderTools('cuneiform-converter')
    expect(screen.getByText('Cuneiform Converter Mock')).toBeInTheDocument()
  })

  it('renders map content', async () => {
    renderTools('map')
    expect(await screen.findByText('Map Mock')).toBeInTheDocument()
  })

  it('renders introduction for unknown activeTab', () => {
    renderTools('unknown-tab' as ToolsActiveTab)
    expect(screen.getByText('Welcome to eBL Tools')).toBeInTheDocument()
  })
})
