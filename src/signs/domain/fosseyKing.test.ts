import { fosseyDynasties, fosseyKingLabel } from 'signs/domain/fosseyKing'
import { Fossey } from 'signs/domain/Sign'

it('shows the king and his reign from the List of Kings', () => {
  expect(fosseyKingLabel({ orderGlobal: 13 })).toEqual('Šulgi, 2092–2045 BCE')
})

it('marks an uncertain king', () => {
  expect(fosseyKingLabel({ orderGlobal: 13, isUncertain: true })).toEqual(
    'Šulgi?, 2092–2045 BCE',
  )
})

it('shows only the name when the list gives no years', () => {
  expect(fosseyKingLabel({ orderGlobal: 0.11 })).toEqual('Ur-Nanše')
})

it('shows nothing for an unknown king', () => {
  expect(fosseyKingLabel({ orderGlobal: -1 })).toBeNull()
})

function fossey(number: number, orderGlobal?: number): Fossey {
  return {
    page: 40,
    number,
    reference: '',
    museumNumber: null,
    sign: '<svg/>',
    king: orderGlobal === undefined ? null : { orderGlobal },
  }
}

test('fosseyDynasties gives the first form of each dynasty in chronological order', () => {
  expect(
    fosseyDynasties([
      fossey(1),
      fossey(2, 87),
      fossey(3, 1),
      fossey(4, 88),
      fossey(5, 1),
      fossey(6, 999999),
    ]),
  ).toEqual([
    {
      name: 'Dynasty of Akkad',
      anchor: 'fossey-dynasty-of-akkad',
      first: 2,
      count: 2,
    },
    {
      name: 'Kassite Dynasty',
      anchor: 'fossey-kassite-dynasty',
      first: 1,
      count: 2,
    },
    {
      name: 'No king given',
      anchor: 'fossey-no-king-given',
      first: 0,
      count: 2,
    },
  ])
})
