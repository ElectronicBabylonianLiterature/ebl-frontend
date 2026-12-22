import { getEntityRoutes } from 'router/toolsRoutes.entities'
import BibliographyService from 'bibliography/application/BibliographyService'

jest.mock('bibliography/application/BibliographyService')

const bibliographyService = new (BibliographyService as jest.Mock<
  jest.Mocked<BibliographyService>
>)()

function getRouteElement(path: string, routeProps: object): JSX.Element {
  const route = getEntityRoutes({
    sitemap: false,
    bibliographyService,
  } as unknown as Parameters<typeof getEntityRoutes>[0]).find(
    (route) => route.props.path === path,
  )
  expect(route).toBeDefined()
  return route?.props.render(routeProps) as JSX.Element
}

it('gives the bibliography editor its service and the route props', () => {
  const routeProps = { match: { params: { id: 'RN1' } } }
  const element = getRouteElement('/tools/references/:id/edit', routeProps)

  expect(element.props.title).toBe('Edit Bibliography entry: eBL')
  expect(element.props.children.props).toEqual({
    bibliographyService,
    ...routeProps,
  })
})

it('passes an empty id to the Sumerian entry screen when the route has none', () => {
  const element = getRouteElement('/tools/sumerian-dictionary/:id', {
    match: { params: {} },
  })

  expect(element.props.children.props.encodedId).toBe('')
})
