import SerialQueue from 'common/utils/SerialQueue'

export const savingNotPermittedMessage =
  'You do not have permission to save changes to this chapter.'

export default class ChapterWriteQueue {
  private readonly queue = new SerialQueue()

  constructor(private readonly canWrite: () => boolean) {}

  write<Result>(operation: () => Promise<Result>): Promise<Result> {
    return this.canWrite()
      ? operation()
      : Promise.reject(new Error(savingNotPermittedMessage))
  }

  enqueue<Result>(operation: () => Promise<Result>): Promise<Result> {
    return this.write(() => this.queue.enqueue(() => this.write(operation)))
  }

  settled(): Promise<void> {
    return this.queue.settled()
  }
}
