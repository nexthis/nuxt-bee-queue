import BeeQueue from 'bee-queue'
import { jobRegistry, redisConfig } from '#queue/bee-queue-jobs.mjs'

export default defineNitroPlugin((nitroApp) => {
  const queues: BeeQueue[] = []

  console.log(Object.entries(jobRegistry))

  // Iterate over every job found in server/jobs
  for (const [queueName, jobDefinition] of Object.entries(jobRegistry)) {
    const handler = (jobDefinition as any).default || jobDefinition

    if (!handler) {
      console.warn(`[Nuxt Queue] No handler exported for job: ${queueName}`)
      continue
    }

    // Initialize the Queue (Consumer)
    const queue = new BeeQueue(queueName, {
      redis: redisConfig,
      isWorker: true,
    })

    // Process the queue
    const concurrency = handler.concurrency || 1

    console.log(`[Nuxt Queue] specialized worker started: ${queueName} (Concurrency: ${concurrency}) ${JSON.stringify(redisConfig)}`)

    queue.on('ready', function () {
      queue.process(concurrency, handler.process)
    })

    queues.push(queue)
  }

  // Graceful Shutdown
  nitroApp.hooks.hook('close', async () => {
    await Promise.all(queues.map(q => q.close()))
  })
})
