import { Link, type ErrorComponentProps } from '@tanstack/react-router'

type PageMessageProps = {
  title: string
  description: string
}

function PageMessage({ title, description }: PageMessageProps) {
  return (
    <div className="page-message" role="alert">
      <h1>{title}</h1>
      <p>{description}</p>
      <Link to="/" className="button">
        Back to catalog
      </Link>
    </div>
  )
}

export function RouteError({ error }: ErrorComponentProps) {
  console.error(error)
  return <PageMessage title="Something went wrong" description="Please reload the page and try again." />
}

export function NotFound() {
  return <PageMessage title="Page not found" description="The page you are looking for does not exist." />
}
