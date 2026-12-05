import React, { useState } from 'react'
import {
  Button,
  Col,
  Form,
  FormControl,
  OverlayTrigger,
  Row,
} from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'
import { stringify } from 'common/utils/queryString'
import { SignQuery } from 'signs/domain/Sign'
import { normalizeSignListNumber } from 'signs/domain/mesZlNumber'
import SignsSearchHelpPopover from 'signs/ui/search/SignsSearchHelpPopover'
import { signSearchCatalogues } from 'signs/ui/search/signSearchCatalogues'

function CatalogueHelpButton(): JSX.Element {
  return (
    <OverlayTrigger placement="right" overlay={SignsSearchHelpPopover()}>
      <button
        type="button"
        aria-label="Catalogue abbreviations"
        className="btn btn-link p-0 border-0 align-baseline"
      >
        <i className="fas fa-info-circle" aria-hidden="true" />
      </button>
    </OverlayTrigger>
  )
}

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
      <Form.Group as={Row} className="mb-2" controlId="signs-search-catalogue">
        <Col sm={2} className="signs__catalogue-label">
          <Form.Label className="mb-0">Catalogue</Form.Label>
          <CatalogueHelpButton />
        </Col>
        <Col sm={6}>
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
        </Col>
      </Form.Group>
      <Form.Group as={Row} controlId="signs-search-catalogue-number">
        <Form.Label column sm={2}>
          Catalogue number
        </Form.Label>
        <Col sm={6}>
          <FormControl
            type="text"
            value={listsNumber}
            placeholder="Number"
            onChange={(event): void => setListsNumber(event.target.value)}
          />
        </Col>
        <Col sm={4}>
          <Button type="submit" variant="primary">
            Query catalogue
          </Button>
        </Col>
      </Form.Group>
    </Form>
  )
}
