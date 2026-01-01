export default defineNuxtConfig({
  modules: ['../src/module', '@nuxthub/core'],
  devtools: { enabled: true },
  hub: {
    db: {
      dialect: 'postgresql',
      driver: 'postgres-js', // Optional: explicitly choose driver
      connection: {
        connectionString: process.env.DATABASE_URL,
      },
    },
  },
  nuxtBeeQueue: {
    infernalQueue: false,
  },
})
