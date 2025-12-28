import BeeQueue from 'bee-queue'
// @ts-expect-error - This is the virtual file we created in the module
import { redisConfig } from '#queue/bee-queue-jobs.mjs'

const _queues: Record<string, BeeQueue> = {}

export const useQueue = (name: string): BeeQueue => {
  if (!_queues[name]) {
    _queues[name] = new BeeQueue(name, {
      redis: redisConfig,
      isWorker: false,
    })
  }
  return _queues[name]
}
