import { defineNuxtModule, createResolver, addServerImports, addServerTemplate, addTemplate, addServerPlugin } from '@nuxt/kit'
import { parse, relative } from 'node:path'
import fs from 'node:fs'
import type { Plugin } from 'rollup'
import scanFolder from './utils/scanFolder'

// Module options TypeScript interface definition
export interface ModuleOptions {
  redis?: string
  infernalQueue?: boolean
}

export default defineNuxtModule<ModuleOptions>({
  meta: {
    name: 'nuxt-bee-queue',
    configKey: 'queue',
  },
  // Default configuration options of the Nuxt module
  defaults: {
    redis: 'redis://localhost:6379',
    infernalQueue: true,
  },
  async setup(options, nuxt) {
    const resolver = createResolver(import.meta.url)

    // 1. Locate the User's Job Files
    const jobsDir = resolver.resolve(nuxt.options.serverDir, 'job')

    addServerTemplate({
      filename: '#queue/bee-queue-jobs.mjs', // Virtual filename
      getContents: () => {
        const imports: string[] = []
        const mapEntries: string[] = []

        // Ensure directory exists to avoid build errors
        if (fs.existsSync(jobsDir)) {
          const jobFiles = fs.readdirSync(jobsDir).filter(f => f.endsWith('.ts') || f.endsWith('.mjs'))

          jobFiles.forEach((file, index) => {
            const name = parse(file).name
            const importName = `job_${index}`

            // Resolve absolute path for the import
            const absolutePath = resolver.resolve(jobsDir, file)

            imports.push(`import ${importName} from '${absolutePath}'`)
            mapEntries.push(`'${name}': ${importName}`)
          })
        }

        return `
          ${imports.join('\n')}
          import { createClient } from 'redis';

          export const jobRegistry = {
            ${mapEntries.join(',\n')}
          }

          let client = globalThis.redis;

          if (!client) {
            client = createClient({
              url: "${options.redis}"
            });

            client.instanceId = Math.floor(Math.random() * 10000);

            // In Redis v4+, you must explicitly connect
            if (!client.isOpen) {
              client.connect().catch(console.error);
            }

            // Save to global for hot-reloading
            if (process.env.NODE_ENV !== 'production') {
              globalThis.redis = client;
            }
          }

          export const redis = client;
        `
      },
    })

    // Add TypeScript support for the alias
    nuxt.hook('nitro:prepare:types', ({ references }) => {
      references.push({
        path: resolver.resolve(nuxt.options.buildDir, 'types/bee-queue-jobs.d.ts'),
      })
    })

    // Generate the declaration file so VS Code doesn't error on the import
    addTemplate({
      filename: 'types/bee-queue-jobs.d.ts',
      getContents: () => `
            declare module '#queue/bee-queue-jobs.mjs' {
                export const jobRegistry: Record<string, any>;
                export const redis: RedisClientType;
            }
        `,
    })

    addTemplate({
      filename: 'types/bee-queue-types.d.ts',
      getContents: () => {
        const names: Array<string> = []
        const jobMappings: string[] = []
        // Ensure directory exists to avoid build errors
        if (fs.existsSync(jobsDir)) {
          const jobFiles = fs.readdirSync(jobsDir).filter(f => f.endsWith('.ts') || f.endsWith('.mjs'))

          jobFiles.forEach((file, _index) => {
            const name = parse(file).name
            names.push(`"${name}"`)
            jobMappings.push(`    '${name}': typeof import('~/server/job/${name}').default`)
          })
        }

        return `
            import type {  RedisClientType } from 'redis'
            export type JobsNamesType = ${!names.length ? '""' : names.join('|')}

            export interface QueueJobs{
              ${jobMappings.join('\n')}
            }
        `
      },
    })

    addServerImports({
      name: 'defineJob',
      as: 'defineJob',
      from: resolver.resolve('./runtime/server/utils/defineJob'),
    })

    addServerImports([{
      name: 'useQueue',
      from: resolver.resolve('./runtime/server/utils/useQueue'),
    }])

    if (options.infernalQueue && process.env.NODE_ENV == 'development') {
      addServerPlugin(resolver.resolve('./plugins/workerRunner'))
    }

    function createWorkersRollupPlugin(): Plugin {
      const VIRTUAL_ID = '\u0000nuxt-bee-queue-entry'
      let virtualCode = ''
      let entryRefId: string | null = null
      return {
        name: 'nuxt-bee-queue-emit',
        async buildStart() {
          const workerFiles = await scanFolder(jobsDir)
          if (workerFiles.length === 0) {
            virtualCode = ''
            return
          }
          virtualCode = fs.readFileSync(resolver.resolve('./template/worker.js'), 'utf8')
          for (const id of workerFiles) {
            this.addWatchFile(id)
          }
          // Emit the virtual workers entry as its own chunk early in the build
          entryRefId = this.emitFile({ type: 'chunk', id: VIRTUAL_ID, fileName: 'workers/_entry.mjs' })
        },
        resolveId(id: string) {
          if (id === VIRTUAL_ID) return VIRTUAL_ID
        },
        load(id: string) {
          if (id === VIRTUAL_ID) return virtualCode ?? 'export {}\n'
        },
        generateBundle() {
          if (!virtualCode || !entryRefId) return
          const entryFile = this.getFileName(entryRefId)
          const fromDir = 'workers'
          const rel = './' + relative(fromDir, entryFile).split('\\').join('/')
          const wrapper = fs.readFileSync(resolver.resolve('./template/main.js'), 'utf8').replace('{{$rel}}', rel)

          this.emitFile({ type: 'asset', fileName: 'workers/index.mjs', source: wrapper })
        },
      }
    }

    // Inject our Rollup plugin into Nitro so it emits the workers chunk without a separate build
    nuxt.hooks.hook('nitro:config', (nitroConfig) => {
      nitroConfig.rollupConfig = nitroConfig.rollupConfig ?? {}
      const plugin = createWorkersRollupPlugin()
      const current = nitroConfig.rollupConfig.plugins
      if (Array.isArray(current)) {
        nitroConfig.rollupConfig.plugins = [...current, plugin]
      }
      else if (current) {
        nitroConfig.rollupConfig.plugins = [current, plugin]
      }
      else {
        nitroConfig.rollupConfig.plugins = [plugin]
      }
    })
  },
})
