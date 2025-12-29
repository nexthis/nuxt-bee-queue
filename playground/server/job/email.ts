export default defineJob<null, null>({
  process: async (_job) => {
    console.log('TODO')
  },

  setting: {
    sendEvents: false,
    removeOnSuccess: true,
  },
})
