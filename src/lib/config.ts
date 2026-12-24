export type Config = {
  /** Address of the API, without a slash at the end. */
  apiUrl: string
  /** Version of the site. */
  version: string
}

declare global {
  interface Window {
    wdawt?: Config
  }
}

/** Reads what `/config.js` wrote. The address changes between environments, not the image. */
export function readConfig(source: Config | undefined = window.wdawt): Config {
  if (!source?.apiUrl) {
    throw new Error("The address of the API is missing from /config.js")
  }
  return { ...source, apiUrl: source.apiUrl.replace(/\/+$/, "") }
}
