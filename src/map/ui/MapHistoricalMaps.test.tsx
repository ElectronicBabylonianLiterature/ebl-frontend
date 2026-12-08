import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { decodeHistoricalMaps } from 'map/domain/historicalMaps'
import { rawHistoricalMap } from 'map/testSupport/historicalMap.testSupport'
import MapHistoricalMaps from 'map/ui/MapHistoricalMaps'
import MapHistoricalMapInfo from 'map/ui/MapHistoricalMapInfo'

const maps = decodeHistoricalMaps([rawHistoricalMap])
const [selected] = maps

function props() {
  return {
    enabled: true,
    maps,
    selected: undefined,
    opacity: 70,
    hasError: false,
    isLoadingTiles: false,
    catalogStatus: 'ready' as const,
    hasRequestedMap: false,
    requestedMapMissing: false,
    fitToPlan: jest.fn(),
    retry: jest.fn(),
    retryCatalog: jest.fn(),
    select: jest.fn(),
    setOpacity: jest.fn(),
  }
}

it('labels the controls and moves focus to the selector when retrying the selected map', () => {
  const initial = props()
  const { rerender } = render(<MapHistoricalMaps {...initial} />)
  const selector = screen.getByRole('combobox', { name: 'Historical map' })
  expect(
    screen.getByRole('group', { name: rawHistoricalMap.siteName }),
  ).toBeVisible()
  expect(
    screen.queryByText(selected.title, { selector: 'p' }),
  ).not.toBeInTheDocument()
  expect(screen.queryByRole('slider')).not.toBeInTheDocument()
  fireEvent.change(selector, { target: { value: selected.id } })
  expect(initial.select).toHaveBeenCalledWith(selected)
  rerender(<MapHistoricalMaps {...initial} selected={selected} hasError />)
  expect(screen.getByText(selected.title, { selector: 'p' })).toBeVisible()
  expect(screen.getByText(selected.attribution)).not.toBeVisible()
  fireEvent.click(screen.getByText('Source and accuracy'))
  expect(screen.getByText(selected.attribution)).toBeVisible()
  expect(screen.getByText(selected.description)).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Fit to plan' }))
  expect(initial.fitToPlan).toHaveBeenCalledTimes(1)
  fireEvent.click(screen.getByRole('button', { name: 'Retry map' }))
  expect(initial.retry).toHaveBeenCalledTimes(1)
  expect(selector).toHaveFocus()
  const opacity = screen.getByRole('slider', { name: 'Opacity' })
  expect(opacity).toHaveAttribute('aria-valuetext', '70%')
  fireEvent.change(opacity, { target: { value: '40' } })
  expect(initial.setOpacity).toHaveBeenCalledWith(40)
  fireEvent.change(selector, { target: { value: '' } })
  expect(initial.select).toHaveBeenLastCalledWith(undefined)
  rerender(<MapHistoricalMaps {...initial} />)
  expect(
    screen.queryByText(selected.title, { selector: 'p' }),
  ).not.toBeInTheDocument()
})

it('reports pending, failed and empty catalogs in the same live region', () => {
  const initial = props()
  const { rerender } = render(
    <MapHistoricalMaps {...initial} maps={[]} catalogStatus="loading" />,
  )
  const status = screen.getByRole('status')
  expect(status).toHaveTextContent('Loading historical maps')
  rerender(
    <MapHistoricalMaps {...initial} maps={[]} catalogStatus="unavailable" />,
  )
  expect(status).toHaveTextContent('catalog could not be loaded')
  fireEvent.click(screen.getByRole('button', { name: 'Retry catalog' }))
  expect(initial.retryCatalog).toHaveBeenCalledTimes(1)
  expect(status).toHaveFocus()
  rerender(<MapHistoricalMaps {...initial} maps={[]} />)
  expect(status).toHaveTextContent('No historical maps')
})

it('keeps the overlay status mounted through loading, failure and recovery', () => {
  const tool = { ...props(), selected }
  const { rerender } = render(
    <MapHistoricalMapInfo tool={{ ...tool, isLoadingTiles: true }} panelOpen />,
  )
  const status = screen.getByRole('status')
  expect(status).toHaveTextContent('Loading historical map tiles')
  rerender(
    <MapHistoricalMapInfo tool={{ ...tool, hasError: true }} panelOpen />,
  )
  expect(status).toHaveTextContent('This historical map could not be loaded.')
  rerender(<MapHistoricalMapInfo tool={tool} panelOpen />)
  expect(status).toBeEmptyDOMElement()
})
