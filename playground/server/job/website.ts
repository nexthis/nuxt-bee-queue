interface JobReturn {
  google: boolean
  amazon: boolean
  youtube: boolean
  facebook: boolean
  apple: boolean
  microsoft: boolean
  netflix: boolean
  wikipedia: boolean
  reddit: boolean
  github: boolean
}
export default defineJob<undefined, JobReturn>({
  process: async (job) => {
    const google = await $fetch.raw('https://www.google.com/', { method: 'HEAD', ignoreResponseError: true })
    job.reportProgress(10)

    // 20%
    const amazon = await $fetch.raw('https://www.amazon.com/', { method: 'HEAD', ignoreResponseError: true })
    job.reportProgress(20)

    // 30%
    const youtube = await $fetch.raw('https://www.youtube.com/', { method: 'HEAD', ignoreResponseError: true })
    job.reportProgress(30)

    // 40%
    const facebook = await $fetch.raw('https://www.facebook.com/', { method: 'HEAD', ignoreResponseError: true })
    job.reportProgress(40)

    // 50%
    const apple = await $fetch.raw('https://www.apple.com/', { method: 'HEAD', ignoreResponseError: true })
    job.reportProgress(50)

    // 60%
    const microsoft = await $fetch.raw('https://www.microsoft.com/', { method: 'HEAD', ignoreResponseError: true })
    job.reportProgress(60)

    // 70%
    const netflix = await $fetch.raw('https://www.netflix.com/', { method: 'HEAD', ignoreResponseError: true })
    job.reportProgress(70)

    // 80%
    const wikipedia = await $fetch.raw('https://www.wikipedia.org/', { method: 'HEAD', ignoreResponseError: true })
    job.reportProgress(80)

    // 90%
    const reddit = await $fetch.raw('https://www.reddit.com/', { method: 'HEAD', ignoreResponseError: true })
    job.reportProgress(90)

    // 100%
    const github = await $fetch.raw('https://github.com/', { method: 'HEAD', ignoreResponseError: true })
    job.reportProgress(100)

    console.log('Test 16')

    return {
      google: google.status === 200,
      amazon: amazon.status === 200,
      youtube: youtube.status === 200,
      facebook: facebook.status === 200,
      apple: apple.status === 200,
      microsoft: microsoft.status === 200,
      netflix: netflix.status === 200,
      wikipedia: wikipedia.status === 200,
      reddit: reddit.status === 200,
      github: github.status === 200,
    }
  },
})
