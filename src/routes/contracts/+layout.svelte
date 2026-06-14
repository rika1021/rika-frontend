<script lang="ts">
  import { onMount } from 'svelte'
  import { goto } from '$app/navigation'
  import { auth } from '$lib/auth.svelte'
  import apiClient from '$lib/apiClient'
  import type { Role } from '$lib/types'

  let { children } = $props()

  const DEMO_ACCOUNTS: Record<Role, { email: string; password: string }> = {
    EMPLOYEE: { email: 'employee@demo.com', password: 'demo1234' },
    LEGAL: { email: 'legal@demo.com', password: 'demo1234' },
    MANAGER: { email: 'manager@demo.com', password: 'demo1234' },
  }

  const ROLE_COLORS: Record<Role, string> = {
    EMPLOYEE: 'bg-violet-100 text-violet-800',
    LEGAL: 'bg-cyan-100 text-cyan-800',
    MANAGER: 'bg-orange-100 text-orange-800',
  }

  let switching = $state(false)

  onMount(() => {
    auth.init()
    if (!localStorage.getItem('auth_token')) {
      goto('/login')
    }
  })

  async function switchRole(role: Role) {
    if (switching || auth.user?.role === role) return
    switching = true
    try {
      const { data } = await apiClient.post('/auth/login', DEMO_ACCOUNTS[role])
      auth.setUser(data.user, data.token)
      window.location.reload()
    } catch {
      // 切換失敗靜默處理
    } finally {
      switching = false
    }
  }
</script>

<div class="min-h-screen bg-gray-50">
  <header class="bg-white border-b border-gray-200 sticky top-0 z-10">
    <div class="max-w-5xl mx-auto px-6 py-3 flex items-center justify-between">
      <a href="/contracts" class="text-lg font-bold text-gray-900 hover:text-blue-600 transition-colors">
        ContractFlow
      </a>

      {#if auth.user}
        <div class="flex items-center gap-4">
          <span class="text-sm text-gray-500">
            {auth.user.name}
            <span class="ml-1.5 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium {ROLE_COLORS[auth.user.role]}">
              {auth.user.role}
            </span>
          </span>

          <div class="flex items-center gap-1.5 border-l border-gray-200 pl-4">
            <span class="text-xs text-gray-400 mr-1">切換角色：</span>
            {#each (['EMPLOYEE', 'LEGAL', 'MANAGER'] as Role[]) as role}
              <button
                onclick={() => switchRole(role)}
                disabled={switching || auth.user?.role === role}
                class="px-2.5 py-1 text-xs rounded-md font-medium transition-all
                  {auth.user?.role === role
                    ? 'bg-blue-600 text-white cursor-default'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200 disabled:opacity-50'}"
              >
                {role}
              </button>
            {/each}
          </div>
        </div>
      {/if}
    </div>
  </header>

  <main class="max-w-5xl mx-auto py-8 px-6">
    {@render children()}
  </main>
</div>
