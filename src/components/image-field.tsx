import { CameraIcon, ImagesIcon, Trash2Icon } from "lucide-react"
import { useRef, type Ref } from "react"
import { useTranslation } from "react-i18next"

import type { MySupplement } from "@/api/my-supplements"
import { PhotoInput } from "@/components/photo-input"
import { Button } from "@/components/ui/button"
import { ErrorText } from "@/components/ui/field"

type ImageFieldProps = {
  /** Nothing until the automatic one is known. */
  url?: string
  source: MySupplement["image_source"]
  error?: string
  onChoosePhoto: (file: File) => void
  onOpenImages: () => void
  /** What was sent or chosen gives way to the automatic one. */
  onRemove: () => void
  /** The browser cannot read the file. */
  onUnreadable: () => void
  /** The button that opens the images. */
  imagesRef: Ref<HTMLButtonElement>
}

const buttonClassName =
  "min-h-11 gap-2 px-1 md:min-h-9 md:gap-1.25 md:text-hint md:leading-normal [&_svg]:size-3.75"

/** Shows at once the image that the supplement will have. It only changes with the form. */
export function ImageField({
  url,
  source,
  error,
  onChoosePhoto,
  onOpenImages,
  onRemove,
  onUnreadable,
  imagesRef,
}: ImageFieldProps) {
  const { t } = useTranslation()
  const input = useRef<HTMLInputElement>(null)
  const isPhoto = source === "photo"

  return (
    <div className="flex min-w-0 flex-col gap-1.75">
      <PhotoInput ref={input} onChoose={onChoosePhoto} />
      <div className="flex grow gap-3.5 md:flex-col md:gap-2">
        <div className="relative min-h-24 w-32 shrink-0 overflow-hidden rounded-tile border bg-muted md:min-h-29 md:w-auto md:grow">
          {url && (
            <img
              src={url}
              alt=""
              onError={onUnreadable}
              className="absolute inset-0 size-full object-cover"
            />
          )}
          {source === "automatic" ? (
            <span
              title={t("form.automaticImage")}
              className="absolute bottom-1.5 left-1.5 rounded-[7px] bg-popover px-2 py-0.5 text-[12.5px] leading-normal font-semibold text-muted-foreground"
            >
              {t("form.automatic")}
            </span>
          ) : (
            <button
              type="button"
              aria-label={t(isPhoto ? "form.removePhoto" : "form.removeImage")}
              onClick={onRemove}
              className="absolute top-1.5 right-1.5 inline-flex min-h-10 items-center rounded-[9px] bg-popover px-3 text-foreground md:min-h-9 md:px-2.5 [&_svg]:size-4"
            >
              <Trash2Icon />
            </button>
          )}
        </div>
        <div className="grid min-w-0 grow gap-2 md:grow-0 md:grid-cols-2 md:gap-1.5">
          <Button
            variant="outline"
            size="sm"
            title={t("form.photoRules")}
            aria-label={t(isPhoto ? "form.changePhoto" : "form.addPhoto")}
            onClick={() => input.current?.click()}
            className={buttonClassName}
          >
            <CameraIcon />
            {t("form.photo")}
          </Button>
          <Button
            ref={imagesRef}
            variant="outline"
            size="sm"
            aria-label={t("form.openImages")}
            onClick={onOpenImages}
            className={buttonClassName}
          >
            <ImagesIcon />
            {t("form.images")}
          </Button>
        </div>
      </div>
      {error !== undefined && (
        <div role="alert">
          <ErrorText>{error}</ErrorText>
        </div>
      )}
    </div>
  )
}
