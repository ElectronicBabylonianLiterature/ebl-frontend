import React from 'react'
import { render, screen } from '@testing-library/react'
import withData, { WithData } from 'http/withData'

interface Props {
  name: string
}

function renderWithErrorView(error: Error): void {
  const InnerComponent = (props: WithData<Props, string>): JSX.Element => (
    <p>{props.data}</p>
  )
  const ComponentWithData = withData<Props, unknown, string>(
    InnerComponent,
    () => Promise.reject(error),
    {
      errorView: (viewError, props) =>
        viewError.message === 'missing' ? (
          <p>No entry named {props.name}</p>
        ) : null,
    },
  )
  render(<ComponentWithData name="lugal" />)
}

test('shows the custom view for an error it handles', async () => {
  renderWithErrorView(new Error('missing'))
  expect(await screen.findByText('No entry named lugal')).toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

test('shows the error alert for an error the view leaves alone', async () => {
  renderWithErrorView(new Error('broken'))
  expect(await screen.findByRole('alert')).toHaveTextContent('broken')
})
