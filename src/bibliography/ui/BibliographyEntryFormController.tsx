import React, { Component } from 'react'

import Spinner, { LoadingStatus } from 'common/ui/Spinner'
import ErrorAlert from 'common/errors/ErrorAlert'
import SessionContext from 'auth/SessionContext'
import BibliographyEntry from 'bibliography/domain/BibliographyEntry'
import type EntryForm from 'bibliography/ui/BibliographyEntryForm'
import SupersedableOperation from 'common/utils/SupersedableOperation'
import applyWhenCurrent from 'common/utils/applyWhenCurrent'
import unavailableRoute from 'router/unavailableRoute'

type FormComponent = React.ComponentType<React.ComponentProps<typeof EntryForm>>

const BibliographyEntryForm = React.lazy<FormComponent>(() =>
  import('bibliography/ui/BibliographyEntryForm').catch(() =>
    unavailableRoute('bibliography form', 'div'),
  ),
)

interface Props {
  entry: BibliographyEntry
  onSubmit: (
    entry: BibliographyEntry,
  ) => Promise<BibliographyEntry | void | unknown>
}
export default class BibliographyEntryFormController extends Component<
  Props,
  { error: Error | null; saving: boolean }
> {
  static contextType = SessionContext
  context!: React.ContextType<typeof SessionContext>

  private readonly submitOperation = new SupersedableOperation()

  constructor(props: Props) {
    super(props)
    this.state = {
      error: null,
      saving: false,
    }
  }
  componentWillUnmount(): void {
    this.submitOperation.supersede()
  }

  get disabled(): boolean {
    return this.state.saving || !this.context.isAllowedToWriteBibliography()
  }

  handleSubmit = (entry: BibliographyEntry): void => {
    this.setState({ error: null, saving: true })
    applyWhenCurrent(() => this.props.onSubmit(entry), {
      onSuccess: () => {
        this.setState({ error: null, saving: false })
      },
      onError: (error) => {
        this.setState({ error: error, saving: false })
      },
    })(this.submitOperation.start())
  }

  render(): JSX.Element {
    return (
      <>
        <React.Suspense
          fallback={<LoadingStatus>Loading bibliography form…</LoadingStatus>}
        >
          <BibliographyEntryForm
            value={this.props.entry}
            onSubmit={this.handleSubmit}
            disabled={this.disabled}
          />
        </React.Suspense>
        <Spinner loading={this.state.saving}>Saving...</Spinner>
        <ErrorAlert error={this.state.error} />
      </>
    )
  }
}
