import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { fragment } from 'test-support/test-fragment'
import { Fragment } from 'fragmentarium/domain/fragment'
import { Text } from 'transliteration/domain/text'
import LemmaSaveFeedback from 'fragmentarium/ui/fragment/lemma-annotation/LemmaSaveFeedback'
import { LemmaSaveNeedsReload } from 'fragmentarium/ui/fragment/lemma-annotation/saveLemmaAnnotations'

it.each([
  {
    name: 'changed',
    reload: () =>
      Promise.resolve(
        Fragment.create({ ...fragment, text: new Text({ lines: [] }) }),
      ),
    message: /tablet has changed on the server/,
  },
  {
    name: 'unavailable',
    reload: () => Promise.reject(new Error('Unavailable')),
    message: /could not check the tablet/i,
  },
])(
  'keeps the replay guard if the tablet is $name',
  async ({ reload, message }) => {
    const onRecovered = jest.fn()
    render(
      <LemmaSaveFeedback
        error={new LemmaSaveNeedsReload('Save outcome unknown')}
        text={fragment.text}
        reload={reload}
        onRecovered={onRecovered}
      />,
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Check tablet and keep edits' }),
    )
    expect(await screen.findByRole('status')).toHaveTextContent(message)
    expect(onRecovered).not.toHaveBeenCalled()
  },
)
