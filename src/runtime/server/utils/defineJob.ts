import type { Job, DoneCallback, QueueSettings } from 'bee-queue'

// Define the shape of the job handler
export interface JobHandler<T, D> {
  concurrency?: number
  process: (job: Job<T>, done: DoneCallback<D>) => Promise<unknown> | unknown
  setting?: QueueSettings
}

export function defineJob<TPayload, TResult>(handler: ((job: Job<TPayload>) => TResult) | JobHandler<TPayload, TResult>): JobHandler<TPayload, TResult> {
  if (typeof handler === 'function') {
    return { process: handler }
  }
  return handler
}
