import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useDebouncedValue } from '../../lib/useDebouncedValue'

export const SEARCH_DEBOUNCE_MS = 300
const MAX_QUERY_LENGTH = 100

type SearchBarProps = {
  query: string
  onQueryChange: (query: string) => void
}

export function SearchBar({ query, onQueryChange }: SearchBarProps) {
  const [text, setText] = useState(query)
  const [syncedQuery, setSyncedQuery] = useState(query)
  const debounced = useDebouncedValue(text.trim(), SEARCH_DEBOUNCE_MS)

  if (query !== syncedQuery) {
    setSyncedQuery(query)
    setText(query)
  }

  const lastDebounced = useRef(debounced)
  useEffect(() => {
    if (lastDebounced.current === debounced) return
    lastDebounced.current = debounced
    if (debounced !== query) onQueryChange(debounced)
  }, [debounced, query, onQueryChange])

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onQueryChange(text.trim())
  }

  return (
    <search className="search-bar">
      <form role="search" onSubmit={submit} action="/">
        <label htmlFor="catalog-search" className="visually-hidden">
          Search products by name
        </label>
        <svg className="search-bar__icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M10.5 4a6.5 6.5 0 1 0 4.03 11.6l4.43 4.43 1.41-1.41-4.43-4.43A6.5 6.5 0 0 0 10.5 4Zm0 2a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Z" />
        </svg>
        <input
          id="catalog-search"
          name="q"
          type="search"
          value={text}
          maxLength={MAX_QUERY_LENGTH}
          placeholder="Search products by name…"
          autoComplete="off"
          enterKeyHint="search"
          onChange={(event) => setText(event.target.value)}
        />
      </form>
    </search>
  )
}
