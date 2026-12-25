import type { Ref } from "react"

type PhotoInputProps = {
  /** The button beside it opens it: `input.current?.click()`. */
  ref: Ref<HTMLInputElement>
  onChoose: (file: File) => void
}

/** Opens the photos of the device. Only a button shows it. */
export function PhotoInput({ ref, onChoose }: PhotoInputProps) {
  return (
    <input
      ref={ref}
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
  )
}
