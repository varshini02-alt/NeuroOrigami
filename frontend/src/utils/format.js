// Backend values like "possible_frustration" or "in_progress" are snake_case by
// design (easy to match in code, log, and store). This turns them into readable
// labels for display -- "Possible frustration", "In progress" -- without CSS
// text-transform tricks, which only capitalize the first letter of the whole
// underscored string rather than treating it as separate words.
export function humanizeLabel(value) {
  if (value === null || value === undefined) return '—'
  const str = String(value)
  const withSpaces = str.replace(/_/g, ' ')
  return withSpaces.charAt(0).toUpperCase() + withSpaces.slice(1).toLowerCase()
}
