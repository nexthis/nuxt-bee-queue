import type { Job, QueueSettings } from 'bee-queue'
import BeeQueue from 'bee-queue'

import { redis } from '#queue/bee-queue-jobs.mjs'
import type { QueueJobs } from '#build/types/bee-queue-types'

const _queues: Record<string, BeeQueue> = {}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ExtractTFromProcess<TProcess> = TProcess extends (job: Job<infer T>, ...args: any[]) => any ? T : never

type CustomQueueSettings = Omit<QueueSettings, 'redis' | 'isWorker'>

export function useQueue<T extends keyof QueueJobs>(name: T, setting?: CustomQueueSettings) {
  type Payload = ExtractTFromProcess<QueueJobs[T]['process']>

  if (!_queues[name]) {
    _queues[name] = new BeeQueue(name, {
      redis: redis,
      isWorker: false,
      ...setting,
    })
  }

  return _queues[name] as BeeQueue<Payload>
}
