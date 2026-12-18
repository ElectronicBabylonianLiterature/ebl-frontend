import React from 'react'
import _ from 'lodash'
import Select, { type SingleValue } from 'react-select'
import { Kings, King } from 'chronology/ui/Kings/Kings'
import { KingDateField } from 'chronology/domain/DateParameters'

const kingOptions = getKingOptions()

export function KingField({
  king,
  setKing,
  setIsCalenderFieldDisplayed,
}: {
  king?: King | KingDateField
  setKing: React.Dispatch<React.SetStateAction<KingDateField | undefined>>
  setIsCalenderFieldDisplayed?: React.Dispatch<React.SetStateAction<boolean>>
}): JSX.Element {
  return (
    <Select
      aria-label="select-king"
      inputId="date-field-king"
      name="date-field-king"
      options={kingOptions}
      onChange={(option) =>
        onKingFieldChange(option, setKing, setIsCalenderFieldDisplayed)
      }
      isSearchable={true}
      autoFocus={false}
      placeholder="King"
      value={king ? getCurrentKingOption(king) : undefined}
    />
  )
}

const onKingFieldChange = (
  option: SingleValue<{ label: string; value: King }>,
  setKing: React.Dispatch<React.SetStateAction<KingDateField | undefined>>,
  setIsCalenderFieldDisplayed?: React.Dispatch<React.SetStateAction<boolean>>,
): void => {
  setKing(option?.value)
  if (setIsCalenderFieldDisplayed) {
    if (option?.value?.dynastyNumber === '2') {
      setIsCalenderFieldDisplayed(true)
    } else {
      setIsCalenderFieldDisplayed(false)
    }
  }
}

function getKingSelectLabel(king: King): string {
  const kingYears = king.date ? ` (${king.date})` : ''
  return `${king.name}${kingYears}, ${king.dynastyName}`
}

function getKingOptions(): Array<{ label: string; value: King }> {
  return Kings.filter((king) => !['16', '17'].includes(king.dynastyNumber)).map(
    (king) => {
      return {
        label: getKingSelectLabel(king),
        value: king,
      }
    },
  )
}

function getCurrentKingOption(
  king?: King | KingDateField,
): { label: string; value: King } | undefined {
  if (king && ('isBroken' in king || 'isUncertain' in king)) {
    const { isBroken, isUncertain, ..._king } = king
    king = _king
  }
  return kingOptions.find((kingOption) => _.isEqual(kingOption.value, king))
}
