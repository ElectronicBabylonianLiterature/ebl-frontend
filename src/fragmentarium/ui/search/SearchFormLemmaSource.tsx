import React from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import { helpColSize } from 'fragmentarium/ui/search/searchFormLayout'

export default function LemmaSourceSearchForm({
  value,
  onChange,
}: {
  value: string | null
  onChange: (value: string) => void
}): JSX.Element {
  return (
    <Form.Group as={Row} controlId="lemmaSource">
      <Col sm={helpColSize} />
      <Col>
        <Form.Select
          aria-label="Lemmas set by a program"
          value={value ?? ''}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">Lemmas of any origin</option>
          <option value="MACHINE">With unchecked machine lemmas</option>
          <option value="MACHINE_REVIEWED">
            With confirmed machine lemmas
          </option>
        </Form.Select>
      </Col>
    </Form.Group>
  )
}
