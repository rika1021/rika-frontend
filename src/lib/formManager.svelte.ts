export function createFormManager() {
  let isLoading = $state(false)
  let error = $state<string | null>(null)

  async function submit<T>(fn: () => Promise<T>): Promise<T | null> {
    isLoading = true
    error = null
    try {
      return await fn()
    } catch (err: unknown) {
      error = err instanceof Error ? err.message : '操作失敗，請稍後重試'
      return null
    } finally {
      isLoading = false
    }
  }

  return {
    get isLoading() {
      return isLoading
    },
    get error() {
      return error
    },
    set error(val: string | null) {
      error = val
    },
    submit,
  }
}
