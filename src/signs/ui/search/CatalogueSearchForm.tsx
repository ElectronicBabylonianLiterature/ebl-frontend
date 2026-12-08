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
        <Col xs={12} md={2} className="signs__catalogue-label">
          <Form.Label htmlFor="signs-search-catalogue" className="mb-0">
            Catalogue
          </Form.Label>
          <CatalogueHelpButton />
        </Col>
        <Col xs={12} sm={6} md={3}>
          <Form.Select
            id="signs-search-catalogue"
            required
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
        </Col>
        <Col xs={12} sm={6} md={3}>
          <Form.Label htmlFor="signs-search-catalogue-number" visuallyHidden>
            Catalogue number
          </Form.Label>
          <FormControl
            id="signs-search-catalogue-number"
            type="text"
            required
            value={listsNumber}
            placeholder="Number"
            onChange={(event): void => setListsNumber(event.target.value)}
          />
        </Col>
        <Col xs={12} md={4} className="d-grid d-md-block">
          <Button type="submit" variant="primary">
            Query catalogue
          </Button>
        </Col>
      </Row>
    </Form>
  )
}
