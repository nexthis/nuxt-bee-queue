export default defineJob({
  process: (job, done) => {
    console.log('processing job ' + job.id)
    setTimeout(function () {
      console.log('done job ' + job.id)
      done(null, job.data.x + job.data.y)
    }, 1000)
  },
})
