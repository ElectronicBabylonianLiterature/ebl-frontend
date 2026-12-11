import React from 'react'
import { render, screen } from '@testing-library/react'
import ExternalResources from 'fragmentarium/ui/info/ExternalResources'
import { fragmentFactory } from 'test-support/fragment-fixtures'

it('lists only the resources the fragment has numbers for', () => {
  const fragment = fragmentFactory.build(
    {},
    { associations: { externalNumbers: { cdliNumber: 'P000001' } } },
  )

  render(<ExternalResources fragment={fragment} />)

  expect(screen.getAllByRole('listitem')).toHaveLength(1)
  expect(screen.getByRole('link')).toHaveAttribute(
    'href',
    expect.stringContaining('P000001'),
  )
})

it('lists the Oracc projects and SEAL numbers of the fragment', () => {
  const fragment = fragmentFactory.build(
    {},
    {
      associations: {
        externalNumbers: {
          cdliNumber: 'P000001',
          oraccNumbers: ['saao/saa01'],
          sealNumbers: ['1234'],
        },
      },
    },
  )

  render(<ExternalResources fragment={fragment} />)

  expect(screen.getByText(/Oracc \(/)).toBeInTheDocument()
  expect(screen.getByText(/SEAL \(/)).toBeInTheDocument()
  expect(screen.getAllByRole('listitem')).toHaveLength(3)
})

it('links to BabMed, showing the museum number instead of the BabMed path', () => {
  const fragment = fragmentFactory.build(
    { number: 'K.67' },
    {
      associations: {
        externalNumbers: {
          babmedNumbers: ['AMT-2/AMT-73-1', 'AMT-2/AMT-74-1'],
        },
      },
    },
  )

  render(<ExternalResources fragment={fragment} />)

  expect(screen.getByText(/BabMed \(/)).toBeInTheDocument()
  expect(screen.queryByText(/AMT-2/)).not.toBeInTheDocument()
  expect(
    screen.getByRole('link', { name: 'BabMed text K.67 [1]' }),
  ).toHaveAttribute(
    'href',
    'https://www.geschkult.fu-berlin.de/e/babmed/Corpora/AMT-2/AMT-73-1/index.html',
  )
  expect(
    screen.getByRole('link', { name: 'BabMed text K.67 [2]' }),
  ).toHaveAttribute(
    'href',
    'https://www.geschkult.fu-berlin.de/e/babmed/Corpora/AMT-2/AMT-74-1/index.html',
  )
})

it('labels a single BabMed link with the bare museum number', () => {
  const fragment = fragmentFactory.build(
    { number: 'K.163' },
    { associations: { externalNumbers: { babmedNumbers: ['AMT/AMT1_1'] } } },
  )

  render(<ExternalResources fragment={fragment} />)

  expect(
    screen.getByRole('link', { name: 'BabMed text K.163' }),
  ).toHaveTextContent('K.163')
})
