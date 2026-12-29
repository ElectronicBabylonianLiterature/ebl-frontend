import React, { ReactElement, useState, useMemo } from 'react'
import { Card, Col, Row } from 'react-bootstrap'
import Annotation, { RawAnnotation } from 'fragmentarium/domain/annotation'
import { AnnotationToken } from 'fragmentarium/domain/annotation-token'
import SubmitAnnotationButton from 'fragmentarium/ui/image-annotation/annotation-tool/SubmitAnnotationButton'
import 'fragmentarium/ui/image-annotation/annotation-tool/editor.css'

export type EditorProps = {
  disabled: boolean
  hoveringAnnotation: Annotation | null
  annotations: readonly Annotation[]
  tokens: ReadonlyArray<ReadonlyArray<AnnotationToken>>
  annotation: RawAnnotation
  onChange(annotation: RawAnnotation): void
  handleSelection(annotation: Annotation): void
}

export default function Editor({
  disabled,
  hoveringAnnotation,
  annotations,
  annotation,
  onChange,
  handleSelection,
  tokens,
}: EditorProps): ReactElement | null {
  const [signOfHoveringButton, setSignOfHoveringButton] = useState<
    string | null
  >(null)

  const selectedPaths = useMemo(
    () => new Set(annotations.map(({ data }) => data.path.join(','))),
    [annotations],
  )

  return (
    <Row className="annotation-readings">
      <Card>
        <Card.Body>
          <Row>
            <Col xs="auto">
              <SubmitAnnotationButton
                disabled={disabled}
                isHoveringOverAnnotation={
                  hoveringAnnotation?.data.value === null
                }
                alreadySelected={false}
                setSignOfHoveringButton={setSignOfHoveringButton}
                token={AnnotationToken.blank()}
                annotation={annotation}
                onClick={onChange}
                handleSelection={handleSelection}
              />
            </Col>
            <Col xs="auto">
              <SubmitAnnotationButton
                disabled={disabled}
                isHoveringOverAnnotation={
                  hoveringAnnotation?.data.value === null
                }
                alreadySelected={false}
                setSignOfHoveringButton={setSignOfHoveringButton}
                token={AnnotationToken.struct()}
                annotation={annotation}
                onClick={onChange}
                handleSelection={handleSelection}
              />
            </Col>
            <Col xs="auto">
              <SubmitAnnotationButton
                disabled={disabled}
                isHoveringOverAnnotation={
                  hoveringAnnotation?.data.value === null
                }
                alreadySelected={false}
                setSignOfHoveringButton={setSignOfHoveringButton}
                token={AnnotationToken.unclear([])}
                annotation={annotation}
                onClick={onChange}
                handleSelection={handleSelection}
              />
            </Col>

            <Col className="text-end">
              {signOfHoveringButton && <div>{signOfHoveringButton}</div>}
            </Col>
          </Row>
          <hr />
          {tokens.map((line, index) => (
            <div key={index}>
              {line.map((token) => (
                <span key={token.path.join(',')}>
                  {token.enabled ? (
                    <SubmitAnnotationButton
                      disabled={disabled}
                      isHoveringOverAnnotation={token.isEqualPath(
                        hoveringAnnotation,
                      )}
                      setSignOfHoveringButton={setSignOfHoveringButton}
                      handleSelection={handleSelection}
                      alreadySelected={selectedPaths.has(token.path.join(','))}
                      token={token}
                      annotation={annotation}
                      onClick={onChange}
                    />
                  ) : (
                    token.displayValue
                  )}{' '}
                </span>
              ))}
            </div>
          ))}
        </Card.Body>
      </Card>
    </Row>
  )
}
