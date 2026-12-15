import { useState } from 'react'

export default function SearchBar({ onSearch }) {
  const [text, setText] = useState('')

  // Both Enter and the button submit the form.
  const submit = (event) => {
    event.preventDefault()
    onSearch(text.trim())
  }

  const change = (event) => {
    const value = event.target.value
    setText(value)
    // Clearing the field (also with the × button) returns to the home page.
    if (value.trim() === '') onSearch('')
  }

  return (
    <form role="search" onSubmit={submit} className="mb-6 flex gap-2">
      <input
        type="search"
        value={text}
        onChange={change}
        placeholder="Search by title"
        aria-label="Search by title"
        className="min-w-0 flex-1 rounded-lg border border-cream/20 bg-panel px-4 py-2 outline-none placeholder:text-cream/40 focus:border-gold"
      />
      <button
        type="submit"
        className="cursor-pointer rounded-lg bg-gold px-5 py-2 font-semibold text-night transition hover:shadow-glow"
      >
        Search
      </button>
    </form>
  )
}
