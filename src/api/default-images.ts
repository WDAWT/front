import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { api, dataOf } from "./client"
import type { components } from "./schema"

export type DefaultImage = components["schemas"]["DefaultImageResponse"]

// They only change with a new version of the API.
const FOREVER = { staleTime: Infinity }

/** The images of the site, for the supplements without a photo. */
export function useDefaultImages() {
  return useQuery({
    ...FOREVER,
    queryKey: ["default-images"],
    queryFn: ({ signal }) =>
      dataOf(api.GET("/api/v1/default-images", { signal })),
  })
}

/** The one that a supplement gets without any choice. Until it comes, the one of the last name stays. */
export function useAutomaticImage(
  name: string,
  dose_unit: components["schemas"]["DoseUnit"],
  { enabled = true } = {}
) {
  return useQuery({
    ...FOREVER,
    enabled,
    queryKey: ["automatic-image", name, dose_unit],
    queryFn: ({ signal }) =>
      dataOf(
        api.GET("/api/v1/default-images/automatic", {
          params: { query: { name, dose_unit } },
          signal,
        })
      ),
    placeholderData: keepPreviousData,
  })
}
