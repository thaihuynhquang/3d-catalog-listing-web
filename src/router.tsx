import { createBrowserRouter } from 'react-router'
import { Layout } from './components/Layout'
import { NotFound, RouteError } from './components/RouteError'
import { CatalogPage } from './features/catalog/CatalogPage'

export const routes = [
  {
    path: '/',
    Component: Layout,
    ErrorBoundary: RouteError,
    children: [
      { index: true, Component: CatalogPage },
      {
        path: 'products/:productId',
        lazy: async () => ({ Component: (await import('./features/product/ProductPage')).ProductPage }),
      },
      {
        path: 'jobs',
        lazy: async () => ({ Component: (await import('./features/jobs/JobsPage')).JobsPage }),
      },
      { path: '*', Component: NotFound },
    ],
  },
]

export function createAppRouter() {
  return createBrowserRouter(routes)
}
