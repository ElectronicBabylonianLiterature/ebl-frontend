import { fosseyKingLabel } from 'signs/domain/fosseyKing'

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
