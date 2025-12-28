export default defineEventHandler(async () => {
  const queue = useQueue('test')

  const job = await queue.createJob('TEST').save()

  return { jobId: job.id }
})
