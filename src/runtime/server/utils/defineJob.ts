import type { Job, QueueSettings } from 'bee-queue'

// Define the shape of the job handler
export interface JobHandler<T = any> {
  concurrency?: number
  process: (job: Job<T>) => Promise<any> | any
}

export const defineJob = <T = any>(
  handler: ((job: Job<T>) => any) | JobHandler<T>,
): JobHandler<T> => {
  if (typeof handler === 'function') {
    return { process: handler }
  }
  return handler
}
