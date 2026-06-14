<script lang="ts">
  import { goto } from '$app/navigation'
  import { onMount } from 'svelte'
  import apiClient from '$lib/apiClient'
  import { auth } from '$lib/auth.svelte'
  import { createFormManager } from '$lib/formManager.svelte'

  const form = createFormManager()

  let email = $state('employee@demo.com')
  let password = $state('demo1234')

  onMount(() => {
    auth.init()
    if (auth.user) goto('/contracts')
  })

  async function handleLogin(e: Event) {
    e.preventDefault()
    await form.submit(async () => {
      const { data } = await apiClient.post('/auth/login', { email, password })
      auth.setUser(data.user, data.token)
      goto('/contracts')
    })
  }
</script>

<div class="min-h-screen bg-gray-50 flex items-center justify-center">
  <div class="bg-white rounded-2xl shadow-sm border border-gray-200 w-full max-w-md p-8">
    <div class="mb-8">
      <h1 class="text-2xl font-bold text-gray-900">ContractFlow</h1>
      <p class="text-gray-500 text-sm mt-1">企業合約審查與版本管理平台</p>
    </div>

    <form onsubmit={handleLogin} class="space-y-5">
      <div>
        <label for="email" class="block text-sm font-medium text-gray-700 mb-1.5">電子郵件</label>
        <input
          id="email"
          type="email"
          bind:value={email}
          required
          class="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="email@example.com"
        />
      </div>

      <div>
        <label for="password" class="block text-sm font-medium text-gray-700 mb-1.5">密碼</label>
        <input
          id="password"
          type="password"
          bind:value={password}
          required
          class="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="••••••••"
        />
      </div>

      {#if form.error}
        <p class="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
          {form.error}
        </p>
      {/if}

      <button
        type="submit"
        disabled={form.isLoading}
        class="w-full py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {form.isLoading ? '登入中...' : '登入'}
      </button>
    </form>

    <div class="mt-6 pt-5 border-t border-gray-100">
      <p class="text-xs font-medium text-gray-500 mb-3">Demo 帳號（密碼均為 demo1234）</p>
      <div class="grid grid-cols-3 gap-2">
        {#each [
          { label: 'EMPLOYEE', email: 'employee@demo.com' },
          { label: 'LEGAL', email: 'legal@demo.com' },
          { label: 'MANAGER', email: 'manager@demo.com' },
        ] as account}
          <button
            type="button"
            onclick={() => { email = account.email; password = 'demo1234' }}
            class="text-xs py-1.5 px-2 rounded-lg border border-gray-200 text-gray-600 hover:border-blue-400 hover:text-blue-600 transition-colors"
          >
            {account.label}
          </button>
        {/each}
      </div>
    </div>
  </div>
</div>
