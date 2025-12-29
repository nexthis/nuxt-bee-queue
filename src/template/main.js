// Note: '${rel}' from your template should be replaced with the actual relative path
import { createWorkersApp } from '{{$rel}}'
import { consola } from 'consola'

const logger = consola.create({}).withTag('nuxt-bee-queue')

// Initialize the app and catch immediate startup errors
const appPromise = createWorkersApp().catch((err) => {
  logger.error('failed to start workers', err)
  process.exit(1)
})

let shuttingDown = false

const shutdown = async (signal) => {
  if (shuttingDown) return
  shuttingDown = true

  // 1. Log the start of the shutdown
  try {
    const signalText = signal ? ` (${signal})` : ''
    logger.info(`closing workers${signalText}...`)
  }
  catch (e) {
    // Fallback if consola fails
    console.warn('nuxt-bee-queue: failed to log shutdown start', e)
  }

  try {
    const app = await appPromise

    // 2. Log the specific workers being closed
    try {
      const names = (app?.workers || [])
        .map(w => w && w.name)
        .filter(Boolean)

      logger.info('closing workers:\n' + names.map(n => ' - ' + n).join('\n'))
    }
    catch (eL) {
      console.warn('nuxt-bee-queue: failed to log workers list on shutdown', eL)
    }

    // 3. Stop the application
    // await app.stop()

    // 4. Log success
    try {
      logger.success('workers closed')
    }
    catch (e2) {
      console.warn('nuxt-bee-queue: failed to log shutdown complete', e2)
    }
  }
  catch (err) {
    // Handle errors that occur during the stopping process
    try {
      logger.error('shutdown error', err)
    }
    catch (e3) {
      console.warn('nuxt-bee-queue: failed to log shutdown error', e3)
    }
  }
  finally {
    // Ensure the process exits cleanly after the event loop ticks
    setTimeout(() => process.exit(0), 0)
  }
};

// Register signal listeners
['SIGINT', 'SIGTERM', 'SIGQUIT'].forEach((sig) => {
  process.on(sig, () => shutdown(sig))
})

process.on('beforeExit', () => shutdown('beforeExit'))
