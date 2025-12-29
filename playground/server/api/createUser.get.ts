export default defineEventHandler(async () => {
  const queue = useQueue('database', { getEvents: false })

  queue.createJob({ firstName: 'John', lastName: 'Doe' }).save()

  return { status: 'inQueue' }
})
