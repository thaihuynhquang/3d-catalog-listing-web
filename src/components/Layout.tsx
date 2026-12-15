import { Link, Outlet } from '@tanstack/react-router'
import { JobsNavBadge } from '../features/jobs/JobsNavBadge'

export function Layout() {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="site-header">
        <div className="site-header__inner">
          <Link to="/" activeOptions={{ exact: true }} className="brand" aria-label="Oak & Atlas home">
            <span className="brand__mark" aria-hidden="true" />
            <span className="brand__name">Oak &amp; Atlas</span>
          </Link>
          <nav aria-label="Main">
            <ul className="site-nav">
              <li>
                <Link to="/" activeOptions={{ exact: true }}>
                  Catalog
                </Link>
              </li>
              <li>
                <Link to="/jobs">
                  Jobs <JobsNavBadge />
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </header>
      <main id="main" className="site-main" tabIndex={-1}>
        <Outlet />
      </main>
    </>
  )
}

export function PageLoading() {
  return <p className="page-loading">Loading…</p>
}
