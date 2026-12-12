import { Suspense } from 'react'
import { NavLink, Outlet, ScrollRestoration } from 'react-router'
import { JobsNavBadge } from '../features/jobs/JobsNavBadge'

export function Layout() {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="site-header">
        <div className="site-header__inner">
          <NavLink to="/" className="brand" aria-label="Oak & Atlas home">
            <span className="brand__mark" aria-hidden="true" />
            <span className="brand__name">Oak &amp; Atlas</span>
          </NavLink>
          <nav aria-label="Main">
            <ul className="site-nav">
              <li>
                <NavLink to="/" end>
                  Catalog
                </NavLink>
              </li>
              <li>
                <NavLink to="/jobs">
                  Jobs <JobsNavBadge />
                </NavLink>
              </li>
            </ul>
          </nav>
        </div>
      </header>
      <main id="main" className="site-main" tabIndex={-1}>
        <Suspense fallback={<p className="page-loading">Loading…</p>}>
          <Outlet />
        </Suspense>
      </main>
      <ScrollRestoration />
    </>
  )
}
