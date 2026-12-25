import { CameraIcon } from "lucide-react"
import { useId, useRef, useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { ApiError } from "@/api/client"
import {
  removeProfilePhoto,
  sendProfilePhoto,
  type Me,
  type ProfilePhoto,
} from "@/api/me"
import { Cover } from "@/components/cover"
import { PhotoInput } from "@/components/photo-input"
import { Avatar } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { ErrorText } from "@/components/ui/field"
import { showErrorToast } from "@/components/ui/toast"
import { errorKey, type ErrorKey } from "@/lib/errors"

export function ProfilePhotos({ me }: { me: Me }) {
  const { t } = useTranslation()

  return (
    <>
      <PhotoLine
        name="avatar"
        title={t("settings.avatar")}
        isThere={me.avatar_url !== null}
      >
        <Avatar user={me} className="size-19 text-[26px]" />
      </PhotoLine>
      <Cover
        user={me}
        className="h-29 rounded-cover md:h-41 md:rounded-[14px]"
      />
      <PhotoLine
        name="background"
        title={t("settings.cover")}
        isThere={me.background_url !== null}
      />
    </>
  )
}

type PhotoLineProps = {
  name: ProfilePhoto
  title: string
  /** There is something to remove. */
  isThere: boolean
  children?: ReactNode
}

/** Changes or removes a photo at once. */
function PhotoLine({ name, title, isThere, children }: PhotoLineProps) {
  const { t } = useTranslation()
  const titleId = useId()
  const input = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<"send" | "remove">()
  const [error, setError] = useState<ErrorKey>()

  async function run(action: "send" | "remove", change: Promise<void>) {
    setPending(action)
    setError(undefined)
    try {
      await change
    } catch (failure) {
      const message = errorKey(failure)
      if (isAboutFile(failure)) setError(message)
      else showErrorToast(t(message))
    } finally {
      setPending(undefined)
    }
  }

  return (
    <div role="group" aria-labelledby={titleId} className="grid gap-1.75">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
        {children}
        <b id={titleId} className="min-w-40 flex-1">
          {title}
        </b>
        <PhotoInput
          ref={input}
          onChoose={(file) => void run("send", sendProfilePhoto(name, file))}
        />
        <div className="flex gap-1">
          <Button
            variant="outline"
            isPending={pending === "send"}
            disabled={pending !== undefined}
            onClick={() => input.current?.click()}
          >
            <CameraIcon />
            {t("common.change")}
          </Button>
          {isThere && (
            <Button
              variant="ghost"
              isPending={pending === "remove"}
              disabled={pending !== undefined}
              onClick={() => void run("remove", removeProfilePhoto(name))}
            >
              {t("common.remove")}
            </Button>
          )}
        </div>
      </div>
      {error && (
        <div role="alert">
          <ErrorText>{t(error)}</ErrorText>
        </div>
      )}
    </div>
  )
}

function isAboutFile(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.code === "invalid_image" || error.code === "image_too_large")
  )
}
