import { jobRegistry, redis } from '#queue/bee-queue-jobs.mjs'
import BeeQueue from 'bee-queue'
import { consola } from 'consola'

const queues = []

// copy of src/template/worker.js
export default defineNitroPlugin((nitroApp) => {
  const logger = consola.create({}).withTag('nuxt-bee-queue')

  try {
    // Iterate over every job found in the registry
    for (const [queueName, jobDefinition] of Object.entries(jobRegistry)) {
      const handler = (jobDefinition).default || jobDefinition

      if (!handler) {
        console.warn(`[Worker] No handler exported for job: ${queueName}`)
        continue
      }

      // Initialize the Queue (Consumer)
      const queue = new BeeQueue(queueName, {
        redis: redis,
        isWorker: true,
        ...handler?.setting,
      })

      // Process the queue
      const concurrency = handler.concurrency || 1
      // console.log(`[Worker] Listening on queue: ${queueName} (Concurrency: ${concurrency})`)

      queue.process(concurrency, handler.process)

      queues.push(queue)
    }

    console.log(`[Worker] All ${queues.length} queues are active.`)
  }
  catch (err) {
    logger.error('failed to initialize workers', err)
  }

  // 4. Clean up on shutdown (CRITICAL)
  // When Nitro/Nuxt shuts down, we must kill the child process to prevent zombies
  nitroApp.hooks.hook('close', async () => {
    await Promise.all(queues.map(q => q.close()))
    console.log('[Worker] All queues closed. Exiting.')
  })
})
