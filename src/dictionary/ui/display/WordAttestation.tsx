import React from 'react'
import { Attestation, AttestedIn } from 'dictionary/domain/Word'
import { attestationPeriods } from 'dictionary/domain/attestationPeriods'
import { findWordSource } from 'dictionary/domain/wordSources'
import MetadataItem from 'dictionary/ui/display/WordMetadataItem'
import 'dictionary/ui/display/wordEntry.sass'

function attestationTitle({ name, sources }: Attestation): string {
  const sourceNames = sources.map((code) => findWordSource(code).title)
  return `${attestationPeriods[name] ?? name}, according to: ${sourceNames.join('; ')}`
}

export default function WordAttestation({
  attestedIn,
}: {
  attestedIn?: AttestedIn
}): JSX.Element | null {
  const attestations = [
    ...(attestedIn?.periods ?? []),
    ...(attestedIn?.places ?? []),
  ]
  return attestations.length > 0 ? (
    <MetadataItem label="Attested in">
      <ul className="word-entry__periods">
        {attestations.map((attestation) => (
          <li
            key={attestation.name}
            className="word-entry__period"
            title={attestationTitle(attestation)}
          >
            {attestation.name}
          </li>
        ))}
      </ul>
    </MetadataItem>
  ) : null
}
