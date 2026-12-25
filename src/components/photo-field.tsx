import { CameraIcon, ImagePlusIcon, Trash2Icon } from "lucide-react"
import { useRef } from "react"
import { useTranslation } from "react-i18next"

import { ErrorText } from "@/components/ui/field"

type PhotoFieldProps = {
  /** Nothing when there is no photo. */
  url?: string | null
  error?: string
  onChoose: (file: File) => void
  onRemove: () => void
  /** The browser cannot read the file. */
  onUnreadable: () => void
}

const chipClassName =
  "relative inline-flex min-h-10 items-center gap-1.5 rounded-[9px] bg-popover px-3 text-[13.5px] font-semibold text-foreground md:min-h-9 md:px-2.5 [&_svg]:size-4"

/** Shows the photo at once. It is only sent with the form. */
export function PhotoField({
  url,
  error,
  onChoose,
  onRemove,
  onUnreadable,
}: PhotoFieldProps) {
  const { t } = useTranslation()
  const input = useRef<HTMLInputElement>(null)
  const choose = () => input.current?.click()

  return (
    <div className="flex flex-col gap-1.75">
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={({ target }) => {
          const file = target.files?.[0]
          // The same file can be chosen again.
          target.value = ""
          if (file) onChoose(file)
        }}
      />
      {url ? (
        <div className="relative flex min-h-37.5 items-end justify-center gap-1.5 overflow-hidden rounded-tile border-[1.5px] p-2 md:min-h-40">
          <img
            src={url}
            alt=""
            onError={onUnreadable}
            className="absolute inset-0 size-full object-cover"
          />
          <button
            type="button"
            aria-label={t("form.changePhoto")}
            onClick={choose}
            className={chipClassName}
          >
            <CameraIcon />
            {t("common.change")}
          </button>
          <button
            type="button"
            aria-label={t("form.removePhoto")}
            onClick={onRemove}
            className={chipClassName}
          >
            <Trash2Icon />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={choose}
          className="flex min-h-19 items-center gap-3.5 rounded-tile border-[1.5px] border-dashed border-input p-3.5 text-left text-sm font-semibold text-accent-foreground md:min-h-40 md:flex-col md:justify-center md:gap-2 md:text-center"
        >
          <ImagePlusIcon className="size-6 shrink-0" />
          <span>
            {t("form.addPhoto")}
            <span className="block text-hint font-normal text-muted-foreground">
              {t("form.photoRules")}
            </span>
          </span>
        </button>
      )}
      {error !== undefined && (
        <div role="alert">
          <ErrorText>{error}</ErrorText>
        </div>
      )}
    </div>
  )
}
