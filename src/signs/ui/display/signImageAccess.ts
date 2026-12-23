import { createContext } from 'react'

export const SignImageAccess = createContext<(() => void) | null>(null)
