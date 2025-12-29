import { fileURLToPath } from 'node:url'
import { resolve as resolvePath } from 'node:path'
import { consola } from 'consola'
import { jobRegistry, redis } from '#queue/bee-queue-jobs.mjs' // Nuxt alias
import BeeQueue from 'bee-queue'

const queues = []

export async function createWorkersApp() {
  // 2. Handle Terminal Stream Errors
  // Avoid EPIPE crashes when stdout/stderr are closed (e.g., Ctrl+C piping)
  const handleStreamError = (err) => {
    try {
      const code = (typeof err === 'object' && err && 'code' in err) ? err.code : null
      if (code === 'EPIPE') return
    }
    catch (e) {
      if (console.warn) console.warn('nuxt-bee-queue: stream error inspection failed', e)
    }
    throw err
  }

  try {
    process.stdout?.on?.('error', handleStreamError)
  }
  catch (err) {
    console.warn('nuxt-bee-queue: failed to attach stdout error handler', err)
  }
  try {
    process.stderr?.on?.('error', handleStreamError)
  }
  catch (err) {
    console.warn('nuxt-bee-queue: failed to attach stderr error handler', err)
  }

  // 4. Start Workers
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
      console.log(`[Worker] Listening on queue: ${queueName} (Concurrency: ${concurrency})`)

      queue.process(concurrency, handler.process)

      queues.push(queue)
    }

    console.log(`[Worker] All ${queues.length} queues are active.`)
  }
  catch (err) {
    logger.error('failed to initialize workers', err)
  }

  return queues
}

// 5. Main Execution Check
// Checks if this file is being run directly (node entry.mjs) vs imported
const isMain = (() => {
  try {
    if (typeof process === 'undefined' || !process.argv || !process.argv[1]) return false
    const argvPath = resolvePath(process.cwd?.() || '.', process.argv[1])
    const filePath = fileURLToPath(import.meta.url)
    return filePath === argvPath
  }
  catch {
    return false
  }
})()

if (isMain) {
  const logger = consola.create({}).withTag('nuxt-bee-queue')

  const appPromise = createWorkersApp().catch((err) => {
    logger.error('failed to start workers', err)
    process.exit(1)
  })

  const shutdown = async () => {
    try {
      logger.info('closing workers...')
    }
    catch (err) {
      console.warn('nuxt-bee-queue: failed to log shutdown start', err)
    }

    try {
      const queues = await appPromise

      try {
        await Promise.all(queues.map(q => q.close()))
        console.log('[Worker] All queues closed. Exiting.')
      }
      catch (eL) {
        console.warn('nuxt-bee-queue: failed to log workers list on shutdown', eL)
      }

      try {
        logger.success('workers closed')
      }
      catch (err2) {
        console.warn('nuxt-bee-queue: failed to log shutdown complete', err2)
      }
    }
    finally {
      process.exit(0)
    }
  };

  ['SIGINT', 'SIGTERM', 'SIGQUIT'].forEach(sig => process.on(sig, shutdown))
  process.on('beforeExit', shutdown)
}

export default { createWorkersApp }
