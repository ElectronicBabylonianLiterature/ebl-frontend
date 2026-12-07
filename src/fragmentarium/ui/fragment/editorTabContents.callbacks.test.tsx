import FragmentService, {
  EditionFields,
} from 'fragmentarium/application/FragmentService'
import { Fragment } from 'fragmentarium/domain/fragment'
import {
  ArchaeologyContents,
  ColophonContents,
  DisplayContents,
  EditionContents,
  LemmatizationContents,
  ReferencesContents,
  ScopeContents,
  TabsProps,
} from 'fragmentarium/ui/fragment/editorTabContents'
import { Session } from 'auth/Session'
import { Colophon } from 'fragmentarium/domain/Colophon'
import { colophonFactory } from 'test-support/colophon-fixtures'
import {
  ArchaeologyDto,
  toArchaeologyDto,
} from 'fragmentarium/domain/archaeologyDtos'
import { archaeologyFactory } from 'test-support/archaeology-fixtures'
import { LemmaAnnotatorProps } from 'fragmentarium/ui/fragment/lemma-annotation/LemmaAnnotation'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import { referenceFactory } from 'test-support/bibliography-fixtures'
import serializeReference from 'bibliography/application/serializeReference'

import { createTabsProps } from 'fragmentarium/ui/fragment/editorTabContents.testSupport'

jest.mock('fragmentarium/application/FragmentService')
jest.mock('fragmentarium/application/FragmentSearchService')
jest.mock('fragmentarium/application/FindspotService')
jest.mock('dictionary/application/WordService')

const fragmentServiceMock = new (FragmentService as jest.Mock<
  jest.Mocked<FragmentService>
>)()

const fragment = fragmentFactory.build()
const saved = Promise.resolve(fragment)

let onSave: jest.Mock<Promise<Fragment>, [() => Promise<Fragment>]>
let props: TabsProps

beforeEach(() => {
  jest.clearAllMocks()
  onSave = jest.fn((save: () => Promise<Fragment>) => save())
  props = createTabsProps({
    fragment,
    fragmentService: fragmentServiceMock,
    onSave,
  })
})

function propsOf<Props>(element: JSX.Element): Props {
  return element.props as Props
}

describe('every editor tab routes its save through onSave', () => {
  it('EditionContents saves the edition', () => {
    fragmentServiceMock.updateEdition.mockReturnValue(saved)
    const fields: EditionFields = {
      transliteration: 'kur',
      notes: '',
      introduction: '',
    }

    propsOf<{ updateEdition: (fields: EditionFields) => unknown }>(
      EditionContents(props),
    ).updateEdition(fields)

    expect(fragmentServiceMock.updateEdition).toHaveBeenCalledWith(
      fragment.number,
      fields,
    )
    expect(onSave).toHaveBeenCalledWith(expect.any(Function))
  })

  it.each([undefined, jest.fn()])(
    'saves lemma annotations with optional acknowledgment %p',
    (onPersisted) => {
      fragmentServiceMock.updateLemmaAnnotation.mockReturnValue(saved)
      const annotations = {}
      propsOf<Pick<LemmaAnnotatorProps, 'updateAnnotation'>>(
        LemmatizationContents(props),
      ).updateAnnotation(annotations, onPersisted)

      expect(fragmentServiceMock.updateLemmaAnnotation).toHaveBeenCalledWith(
        fragment.number,
        annotations,
        ...(onPersisted ? [onPersisted] : []),
      )
      expect(onSave).toHaveBeenCalledWith(expect.any(Function))
    },
  )

  it('ArchaeologyContents saves the archaeology', () => {
    fragmentServiceMock.updateArchaeology.mockReturnValue(saved)
    const archaeology = toArchaeologyDto(archaeologyFactory.build())

    propsOf<{ updateArchaeology: (dto: ArchaeologyDto) => unknown }>(
      ArchaeologyContents(props),
    ).updateArchaeology(archaeology)

    expect(fragmentServiceMock.updateArchaeology).toHaveBeenCalledWith(
      fragment.number,
      archaeology,
    )
    expect(onSave).toHaveBeenCalledWith(expect.any(Function))
  })

  it('ColophonContents saves the colophon', async () => {
    fragmentServiceMock.updateColophon.mockReturnValue(saved)
    const colophon = colophonFactory.build()

    await propsOf<{ updateColophon: (colophon: Colophon) => Promise<void> }>(
      ColophonContents(props),
    ).updateColophon(colophon)

    expect(fragmentServiceMock.updateColophon).toHaveBeenCalledWith(
      fragment.number,
      colophon,
    )
    expect(onSave).toHaveBeenCalledWith(expect.any(Function))
  })

  it('ScopeContents saves the scopes', async () => {
    fragmentServiceMock.updateScopes.mockReturnValue(saved)
    const scopes = ['CAIC']

    await propsOf<{ updateScopes: (scopes: string[]) => Promise<void> }>(
      ScopeContents(props, {} as Session),
    ).updateScopes(scopes)

    expect(fragmentServiceMock.updateScopes).toHaveBeenCalledWith(
      fragment.number,
      scopes,
    )
    expect(onSave).toHaveBeenCalledWith(expect.any(Function))
  })
})

describe('Colophon and scope updates settle with their save', () => {
  const updates: [string, () => Promise<void>][] = [
    [
      'colophon',
      () =>
        propsOf<{ updateColophon: (colophon: Colophon) => Promise<void> }>(
          ColophonContents(props),
        ).updateColophon(colophonFactory.build()),
    ],
    [
      'scopes',
      () =>
        propsOf<{ updateScopes: (scopes: string[]) => Promise<void> }>(
          ScopeContents(props, {} as Session),
        ).updateScopes(['CAIC']),
    ],
  ]

  it.each(updates)('%s waits for the queued save', async (_name, update) => {
    let finishSave: (saved: Fragment) => void = () => undefined
    onSave.mockReturnValue(
      new Promise<Fragment>((resolve) => {
        finishSave = resolve
      }),
    )
    const settled = jest.fn()

    const updating = update().then(settled)
    await Promise.resolve()
    expect(settled).not.toHaveBeenCalled()

    finishSave(fragment)
    await updating
    expect(settled).toHaveBeenCalled()
  })

  it.each(updates)(
    '%s resolves after a failed save, which the fragment view reports',
    async (_name, update) => {
      onSave.mockReturnValue(Promise.reject(new Error('Save failed')))

      await expect(update()).resolves.toBeUndefined()
    },
  )
})

describe('ArchaeologyContents passes the archaeology it has', () => {
  it('passes the fragment archaeology when there is one', () => {
    const archaeology = archaeologyFactory.build()
    const element = ArchaeologyContents({
      ...props,
      fragment: fragmentFactory.build({}, { associations: { archaeology } }),
    })

    expect(propsOf<{ archaeology: unknown }>(element).archaeology).toEqual(
      archaeology,
    )
  })

  it('passes null when the fragment has none', () => {
    const element = ArchaeologyContents({
      ...props,
      fragment: fragmentFactory.build({ archaeology: undefined }),
    })

    expect(propsOf<{ archaeology: unknown }>(element).archaeology).toBeNull()
  })
})

describe('DisplayContents', () => {
  it('forwards its props to the display', () => {
    expect(propsOf<TabsProps>(DisplayContents(props)).fragment).toBe(fragment)
  })
})

describe('ReferencesContents', () => {
  it('serialises the references before saving them', () => {
    fragmentServiceMock.updateReferences.mockReturnValue(saved)
    const references = [referenceFactory.build()]

    propsOf<{ updateReferences: (references: unknown[]) => unknown }>(
      ReferencesContents(props),
    ).updateReferences(references)

    expect(fragmentServiceMock.updateReferences).toHaveBeenCalledWith(
      fragment.number,
      references.map(serializeReference),
    )
    expect(onSave).toHaveBeenCalledWith(expect.any(Function))
  })

  it('delegates the bibliography search to the fragment service', () => {
    const results = Promise.resolve([])
    fragmentServiceMock.searchBibliography.mockReturnValue(results)

    const returned = propsOf<{
      searchBibliography: (query: string) => unknown
    }>(ReferencesContents(props)).searchBibliography('Borger 1957')

    expect(fragmentServiceMock.searchBibliography).toHaveBeenCalledWith(
      'Borger 1957',
    )
    expect(returned).toBe(results)
  })
})
