import Folio from 'fragmentarium/domain/Folio'
import applicationScopes from 'auth/applicationScopes.json'

export interface Session {
  readonly permissionKey: string

  isAllowedToReadWords(): boolean

  isAllowedToWriteWords(): boolean

  isAllowedToReadFragments(): boolean

  isAllowedToTransliterateFragments(): boolean

  isAllowedToLemmatizeFragments(): boolean

  isAllowedToAnnotateFragments(): boolean

  isAllowedToReadBibliography(): boolean

  isAllowedToWriteBibliography(): boolean

  isAllowedToReadTexts(): boolean

  isAllowedToWriteTexts(): boolean

  isAllowedToCreateProperNouns(): boolean

  hasBetaAccess(): boolean

  isAllowedToReadFolio(folio: Folio): boolean

  isAllowedToReadRealia(): boolean

  isAllowedToReadMesZlKap2(): boolean

  isGuestSession(): boolean
}

class GuestSession implements Session {
  readonly permissionKey: string = 'guest'

  isAllowedToReadWords(): boolean {
    return true
  }

  isAllowedToWriteWords(): boolean {
    return false
  }

  isAllowedToReadFragments(): boolean {
    return true
  }

  isAllowedToTransliterateFragments(): boolean {
    return false
  }

  isAllowedToLemmatizeFragments(): boolean {
    return false
  }

  isAllowedToAnnotateFragments(): boolean {
    return false
  }

  isAllowedToReadBibliography(): boolean {
    return true
  }

  isAllowedToWriteBibliography(): boolean {
    return false
  }

  isAllowedToReadTexts(): boolean {
    return true
  }

  isAllowedToWriteTexts(): boolean {
    return false
  }

  isAllowedToCreateProperNouns(): boolean {
    return false
  }

  hasBetaAccess(): boolean {
    return false
  }

  isAllowedToReadFolio(folio: Folio): boolean {
    return folio.isOpen
  }

  isAllowedToReadRealia(): boolean {
    return false
  }

  isAllowedToReadMesZlKap2(): boolean {
    return false
  }

  isGuestSession(): boolean {
    return true
  }
}

export const guestSession = new GuestSession()

export default class MemorySession implements Session {
  readonly permissionKey: string
  private readonly scopes: ReadonlySet<string>

  constructor(
    scopes: readonly string[],
    apiScopes: readonly string[] = scopes,
  ) {
    this.scopes = new Set(scopes)
    this.permissionKey = JSON.stringify([
      [...this.scopes].sort(),
      [...new Set(apiScopes)].sort(),
    ])
  }

  isAllowedToReadWords(): boolean {
    return this.hasApplicationScope('readWords')
  }

  isAllowedToWriteWords(): boolean {
    return this.hasApplicationScope('writeWords')
  }

  isAllowedToReadFragments(): boolean {
    return this.hasApplicationScope('readFragments')
  }

  isAllowedToTransliterateFragments(): boolean {
    return this.hasApplicationScope('transliterateFragments')
  }

  isAllowedToLemmatizeFragments(): boolean {
    return this.hasApplicationScope('lemmatizeFragments')
  }

  isAllowedToAnnotateFragments(): boolean {
    return this.hasApplicationScope('annotateFragments')
  }

  isAllowedToReadBibliography(): boolean {
    return this.hasApplicationScope('readBibliography')
  }

  isAllowedToWriteBibliography(): boolean {
    return this.hasApplicationScope('writeBibliography')
  }

  isAllowedToReadTexts(): boolean {
    return this.hasApplicationScope('readTexts')
  }

  isAllowedToWriteTexts(): boolean {
    return this.hasApplicationScope('writeTexts')
  }

  isAllowedToCreateProperNouns(): boolean {
    return this.hasApplicationScope('createProperNouns')
  }

  hasBetaAccess(): boolean {
    return this.hasApplicationScope('accessBeta')
  }

  isAllowedToReadRealia(): boolean {
    return this.hasApplicationScope('readRealia')
  }

  isAllowedToReadMesZlKap2(): boolean {
    return this.hasApplicationScope('readMesZlKap2')
  }

  isAllowedToReadFolio(folio: Folio): boolean {
    return folio.isOpen || this.hasApplicationScope(`read${folio.name}Folios`)
  }

  isGuestSession(): boolean {
    return false
  }

  hasApplicationScope(applicationScope: string): boolean {
    const scope = applicationScopes[applicationScope]
    return this.scopes.has(scope)
  }
}

export const invalidSession = new MemorySession([])
export const expiredSession = new MemorySession([])
export const renewingSession = new MemorySession([])
export const renewalFailedSession = new MemorySession([])

export function isSessionRenewalUnresolved(session: Session): boolean {
  return (
    session === expiredSession ||
    session === renewingSession ||
    session === renewalFailedSession
  )
}
