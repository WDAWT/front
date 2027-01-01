import { CheckIcon, SearchIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { useDefaultImages, type DefaultImage } from "@/api/default-images"
import { LoadError } from "@/components/load-error"
import { DialogBody, DialogHeader } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { imageName, searchImages } from "@/lib/default-images"
import type { SetBack } from "@/lib/opened"
import { cn } from "@/lib/utils"

type ImageGalleryProps = {
  /** The one that the supplement has now. */
  chosenId?: string | null
  setBack: SetBack
  /** Without choosing. */
  onBack: () => void
  onChoose: (image: DefaultImage) => void
}

const gridClassName =
  "grid grid-cols-3 gap-x-2.5 gap-y-3.5 md:grid-cols-4 md:gap-x-3.5 md:gap-y-4.5"

/** A step inside a dialog: what closes the dialog only leaves the step. */
export function ImageGallery({
  chosenId,
  setBack,
  onBack,
  onChoose,
}: ImageGalleryProps) {
  const { t, i18n } = useTranslation()
  const [query, setQuery] = useState("")
  const { data, error, refetch } = useDefaultImages()
  const images = data && searchImages(data, query)
  useEffect(() => {
    setBack(() => onBack())
    return () => setBack(undefined)
  })

  return (
    <>
      <DialogHeader
        back={{ label: t("form.backToSupplement"), onClick: () => onBack() }}
      >
        {t("form.imagesTitle")}
      </DialogHeader>
      <div className="grid shrink-0 gap-2 px-4.5 pt-3 pb-2.5 md:px-7 md:pt-4 md:pb-3">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-3.25 left-3.25 text-muted-foreground" />
          <Input
            aria-label={t("form.searchImage")}
            placeholder={t("form.searchImage")}
            maxLength={100}
            autoComplete="off"
            value={query}
            onValueChange={setQuery}
            onKeyDown={(event) => {
              if (event.key !== "Escape" || !query) return
              // It empties the search before it leaves.
              event.preventDefault()
              event.stopPropagation()
              setQuery("")
            }}
            className="pl-10"
          />
        </div>
        <p className="text-hint text-muted-foreground">
          {t("form.imagesHint")}
        </p>
      </div>
      {/* Its height does not follow what is found. */}
      <DialogBody className="pt-1 md:h-140 md:pt-1">
        {error ? (
          <LoadError error={error} onRetry={() => void refetch()} />
        ) : !images ? (
          <div className={gridClassName}>
            {Array.from({ length: 12 }, (_, index) => (
              <Skeleton key={index} className="aspect-4/3 rounded-card" />
            ))}
          </div>
        ) : images.length === 0 ? (
          <p role="status" className="wrap-anywhere text-muted-foreground">
            {t("form.noImage", { query: query.trim() })}
          </p>
        ) : (
          <div
            role="group"
            aria-label={t("form.images")}
            className={gridClassName}
          >
            {images.map((image) => {
              const isChosen = image.id === chosenId
              return (
                <button
                  key={image.id}
                  type="button"
                  aria-pressed={isChosen}
                  onClick={() => onChoose(image)}
                  className="flex min-w-0 flex-col gap-1.5 text-left text-hint leading-[1.35] font-semibold wrap-anywhere md:text-sm md:leading-[1.35]"
                >
                  <span
                    className={cn(
                      "relative block aspect-4/3 w-full overflow-hidden rounded-card border bg-muted",
                      isChosen && "border-2 border-primary"
                    )}
                  >
                    <img
                      src={image.url}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 size-full object-cover"
                    />
                    {isChosen && (
                      <span className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
                        <CheckIcon className="size-3.75" />
                      </span>
                    )}
                  </span>
                  {imageName(image, i18n.language)}
                </button>
              )
            })}
          </div>
        )}
      </DialogBody>
    </>
  )
}
