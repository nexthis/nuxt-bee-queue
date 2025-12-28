import { defineNuxtModule, createResolver, addServerImports, addServerTemplate, addServerPlugin, addTemplate } from '@nuxt/kit'
import { parse } from 'node:path'
import fs from 'node:fs'
// Module options TypeScript interface definition
export interface ModuleOptions {
  redis?: {
    host?: string
    port?: number
  }
}

export default defineNuxtModule<ModuleOptions>({
  meta: {
    name: 'nuxt-queue',
    configKey: 'nuxtQueue',
  },
  // Default configuration options of the Nuxt module
  defaults: {
    redis: {
      host: 'localhost',
      port: 6379,
    },
  },
  async setup(options, nuxt) {
    const resolver = createResolver(import.meta.url)

    // 1. Locate the User's Job Files
    const jobsDir = resolver.resolve(nuxt.options.serverDir, 'job')
    console.log('TEST: ' + jobsDir)

    const test = addServerTemplate({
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

          export const jobRegistry = {
            ${mapEntries.join(',\n')}
          }

          export const redisConfig = ${JSON.stringify(options.redis)}
        `
      },
    })

    // Add TypeScript support for the alias
    nuxt.hook('prepare:types', ({ references }) => {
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
                export const redisConfig: { host: string, port: number };
            }
        `,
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

    addServerPlugin(resolver.resolve('./runtime/server/plugins/bee-queue-runner'))
  },
})
