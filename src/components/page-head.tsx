type PageHeadProps = {
  title: string
  count?: number
  hint?: string
}

export function PageHead({ title, count, hint }: PageHeadProps) {
  return (
    <div className="mb-5 md:mb-7">
      <h1 className="text-3xl font-bold max-md:text-[26px]">
        {title}
        {count !== undefined && (
          <span className="ml-2 inline-block font-medium tracking-normal text-muted-foreground">
            {count}
          </span>
        )}
      </h1>
      {hint && <p className="mt-1.5 text-muted-foreground">{hint}</p>}
    </div>
  )
}
