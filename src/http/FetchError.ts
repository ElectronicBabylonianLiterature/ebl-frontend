export default class FetchError extends TypeError {
  static rethrow(error: Error): never {
    if (error instanceof TypeError) {
      throw new FetchError(error.message, { cause: error })
    }
    throw error
  }
}
