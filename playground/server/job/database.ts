import { db, schema } from 'hub:db'

interface JobPayload {
  firstName: string
  lastName: string
}
type JobReturn = Array<typeof schema.users.$inferSelect>

export default defineJob<JobPayload, JobReturn>({
  process: async (job) => {
    const user = await db.insert(schema.users).values({
      firstName: job.data.firstName,
      lastName: job.data.lastName,
    }).returning()
    console.log('Create User!')

    return user
  },

  setting: {
    sendEvents: false,
    removeOnSuccess: true,
  },
})
