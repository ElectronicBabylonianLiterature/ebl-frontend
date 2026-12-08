import React, { useState } from 'react'
import { Button, Col, Form, FormControl, Row } from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'
import { stringify } from 'common/utils/queryString'
import { SignQuery } from 'signs/domain/Sign'
import replaceTransliteration from 'fragmentarium/domain/replaceTransliteration'
import { parseValue } from 'signs/ui/search/readingQuery'

interface Props {
  signQuery: Partial<SignQuery>
  sign: string | undefined
}

export default function ReadingSearchForm({
  sign,
  signQuery,
}: Props): JSX.Element {
  const navigate = useNavigate()
  const [signQueryState, setSignQueryState] = useState(signQuery)
  const [signState, setSignState] = useState(sign || '')
  const [unnormalizedSignQuery, setUnnormalizedSignQuery] = useState(
    signQuery.value
      ? `${signQuery.value}${signQuery.subIndex ? signQuery.subIndex : ''}`
      : undefined,
  )

  const query = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (unnormalizedSignQuery) {
      navigate(
        `?${stringify({
          isComposite: false,
          isIncludeHomophones: false,
          ...signQueryState,
          ...parseValue(unnormalizedSignQuery),
          sign: replaceTransliteration(signState.toLowerCase()),
          listsName: null,
          listsNumber: null,
        })}`,
      )
    }
  }
  return (
    <Form className="signs__form" onSubmit={query} aria-label="Sign search">
      <Form.Group as={Row} controlId="query">
        <Form.Label column sm={2}>
          Query
        </Form.Label>
        <Col sm={6}>
          <FormControl
            type="text"
            value={signState}
            placeholder="Sign or Reading"
            onChange={(event) => {
              setUnnormalizedSignQuery(event.target.value || '')
              setSignState(event.target.value || '')
            }}
          />
        </Col>
        <Col sm={4} className="d-grid d-sm-block mt-2 mt-sm-0">
          <Button type="submit" variant="primary">
            Query
          </Button>
        </Col>
      </Form.Group>
      <Form.Group>
        <Row>
          <Col xs={12} sm={{ offset: 2, span: 4 }}>
            <Form.Check
              readOnly
              type="radio"
              id="signs-search-include-homophones"
              label="Include Homophones"
              checked={signQueryState.isIncludeHomophones || false}
              onClick={() =>
                setSignQueryState((prevState) => ({
                  ...prevState,
                  isIncludeHomophones: !prevState.isIncludeHomophones,
                  isComposite: false,
                }))
              }
            />
          </Col>
          <Col xs={12} sm={6}>
            <Form.Check
              type="radio"
              readOnly
              id="signs-search-composite-signs"
              label="Composite Signs"
              checked={signQueryState.isComposite || false}
              onClick={() =>
                setSignQueryState((prevState) => ({
                  ...prevState,
                  isComposite: !prevState.isComposite,
                  isIncludeHomophones: false,
                }))
              }
            />
          </Col>
        </Row>
      </Form.Group>
    </Form>
  )
}
