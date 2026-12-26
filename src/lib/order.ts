type Item = { id: string }

/** In the order of these identifiers. What they do not name comes after, as it was. */
export function inOrder<T extends Item>(items: T[], ids: string[]): T[] {
  const named = ids
    .map((id) => items.find((item) => item.id === id))
    .filter((item) => item !== undefined)
  return [...named, ...items.filter(({ id }) => !ids.includes(id))]
}

/** The same list, with one of its items in another place. */
export function move<T>(items: T[], from: number, to: number): T[] {
  return items.toSpliced(from, 1).toSpliced(to, 0, items[from])
}
