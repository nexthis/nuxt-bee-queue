// worker.ts
import BeeQueue from 'bee-queue'
import process from 'node:process'

// Ensure your tsconfig.json maps this alias correctly, or use a relative path
import { jobRegistry, redisConfig } from '#queue/bee-queue-jobs.mjs'

const queues: BeeQueue[] = []

async function startWorkers() {
  console.log('[Worker] Starting background process...')

  // Iterate over every job found in the registry
  for (const [queueName, jobDefinition] of Object.entries(jobRegistry)) {
    const handler = (jobDefinition as any).default || jobDefinition

    if (!handler) {
      console.warn(`[Worker] No handler exported for job: ${queueName}`)
      continue
    }

    // Initialize the Queue (Consumer)
    const queue = new BeeQueue(queueName, {
      redis: redisConfig,
      isWorker: true,
      // You might want to disable "removeOnSuccess" for debugging,
      // but usually, it's good to keep true for production.
      removeOnSuccess: true,
    })

    // Process the queue
    const concurrency = handler.concurrency || 1
    console.log(`[Worker] Listening on queue: ${queueName} (Concurrency: ${concurrency})`)

    queue.process(concurrency, handler.process)

    queues.push(queue)
  }

  console.log(`[Worker] All ${queues.length} queues are active.`)
}

// Graceful Shutdown Logic
async function shutdown(signal: string) {
  console.log(`[Worker] Received ${signal}. Closing queues...`)

  try {
    // Wait for queues to finish current jobs (timeout optional but recommended)
    await Promise.all(queues.map(q => q.close()))
    console.log('[Worker] All queues closed. Exiting.')
    process.exit(0)
  }
  catch (err) {
    console.error('[Worker] Error during shutdown:', err)
    process.exit(1)
  }
}

// Listen for termination signals (CTRL+C, Docker stop, etc.)
process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))

// Start the show
startWorkers().catch((err) => {
  console.error('[Worker] Fatal error starting workers:', err)
  process.exit(1)
})
