type SectionHeadProps = {
  title: string
  count?: number
}

/** The title of a part of a page. */
export function SectionHead({ title, count }: SectionHeadProps) {
  return (
    <h2 className="mb-3.5 text-xl font-strong md:mb-4">
      {title}
      {count !== undefined && (
        <span className="ml-2 inline-block font-medium tracking-normal text-muted-foreground">
          {count}
        </span>
      )}
    </h2>
  )
}
