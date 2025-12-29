export default defineEventHandler(async () => {
  const queue = useQueue('website')

  const job = queue.createJob(undefined)

  job.save()

  job.on('progress', (result: number) => {
    console.log(`progress: ${result}%`)
  })

  job.on('succeeded', (result) => {
    console.log(`Website status ${job.id}: ${JSON.stringify(result)}`)
  })

  queue.on('failed', (job, err) => {
    console.log(`Job ${job.id} failed with error ${err.message}`)
  })

  queue.on('retrying', (job, err) => {
    console.log(
      `Job ${job.id} failed with error ${err.message} but is being retried!`,
    )
  })
  return { status: 'inQueue' }
})
