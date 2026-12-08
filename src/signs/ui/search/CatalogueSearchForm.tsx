import React, { useState } from 'react'
import { Button, Col, Form, FormControl, Row } from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'
import { stringify } from 'common/utils/queryString'
import { SignQuery } from 'signs/domain/Sign'
import { normalizeSignListNumber } from 'signs/domain/mesZlNumber'
import CatalogueHelpButton from 'signs/ui/search/SignsSearchHelpPopover'
import { signSearchCatalogues } from 'signs/ui/search/signSearchCatalogues'

export default function CatalogueSearchForm({
  signQuery,
}: {
  signQuery: Partial<SignQuery>
}): JSX.Element {
  const navigate = useNavigate()
  const [listsName, setListsName] = useState(signQuery.listsName || '')
  const [listsNumber, setListsNumber] = useState(signQuery.listsNumber || '')

  const query = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (listsName && listsNumber) {
      navigate(
        `?${stringify({
          listsName,
          listsNumber: normalizeSignListNumber(listsName, listsNumber),
        })}`,
      )
    }
  }
  return (
    <Form
      className="signs__form"
      onSubmit={query}
      aria-label="Catalogue search"
    >
      <Row className="signs__catalogue-row">
        <Form.Group as={Col} xs={6} md={5} controlId="signs-search-catalogue">
          <div className="signs__catalogue-label">
            <Form.Label className="mb-0">Catalogue</Form.Label>
            <CatalogueHelpButton />
          </div>
          <Form.Select
            value={listsName}
            onChange={(event): void => setListsName(event.target.value)}
          >
            <option value="">Choose a catalogue</option>
            {signSearchCatalogues.map(({ name, label }) => (
              <option key={name} value={name}>
                {label}
              </option>
            ))}
          </Form.Select>
        </Form.Group>
        <Form.Group
          as={Col}
          xs={6}
          md={4}
          controlId="signs-search-catalogue-number"
        >
          <Form.Label className="mb-0">Catalogue number</Form.Label>
          <FormControl
            type="text"
            value={listsNumber}
            placeholder="Number"
            onChange={(event): void => setListsNumber(event.target.value)}
          />
        </Form.Group>
        <Col xs={12} md={3} className="signs__catalogue-submit">
          <Button type="submit" variant="primary">
            Query catalogue
          </Button>
        </Col>
      </Row>
    </Form>
  )
}
