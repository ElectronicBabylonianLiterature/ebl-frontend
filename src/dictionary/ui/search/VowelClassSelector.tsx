import React from 'react'
import { Form } from 'react-bootstrap'
import { vowelClasses } from 'dictionary/domain/wordQuery'

export default function VowelClassSelector({
  selected,
  onChange,
}: {
  selected: readonly string[]
  onChange: (vowelClass: string[]) => void
}): JSX.Element {
  return (
    <div className="search-form__options">
      {vowelClasses.map((vowels) => (
        <Form.Check
          key={vowels}
          type="checkbox"
          id={`vowel-${vowels}`}
          label={vowels}
          checked={selected.includes(vowels)}
          onChange={(event) =>
            onChange(
              event.target.checked
                ? [...selected, vowels]
                : selected.filter((other) => other !== vowels),
            )
          }
        />
      ))}
    </div>
  )
}
