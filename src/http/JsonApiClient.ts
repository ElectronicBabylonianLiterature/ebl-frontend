export interface FetchJsonOptions {
  readonly cache?: RequestCache
  /** A handled GET failure still rejects, but does not trigger an API report. */
  readonly expectedStatus?: 404 | 422
}

export type JsonApiClient = {
  fetchJson: <T = unknown>(
    url: string,
    authorize: boolean,
    signal?: AbortSignal,
    options?: FetchJsonOptions,
  ) => Promise<T>
  fetchBlob: (
    url: string,
    authorize: boolean,
    signal?: AbortSignal,
  ) => Promise<Blob>
  postJson: <T = unknown>(
    url: string,
    body: Record<string, unknown>,
    authorize?: boolean,
    onHttpSuccess?: () => void,
  ) => Promise<T>
}
