<script lang="ts">
  import { onMount } from 'svelte'
  import { goto } from '$app/navigation'
  import apiClient from '$lib/apiClient'
  import { auth } from '$lib/auth.svelte'
  import type { Contract, ContractStatus } from '$lib/types'

  let contracts = $state<Contract[]>([])
  let loading = $state(true)
  let error = $state<string | null>(null)

  const STATUS_LABEL: Record<ContractStatus, string> = {
    DRAFT: '草稿',
    PENDING: '審核中',
    READY: '待簽核',
    SIGNED: '已簽核',
  }

  const STATUS_CLASS: Record<ContractStatus, string> = {
    DRAFT: 'bg-gray-100 text-gray-700',
    PENDING: 'bg-yellow-100 text-yellow-800',
    READY: 'bg-blue-100 text-blue-800',
    SIGNED: 'bg-green-100 text-green-800',
  }

  function formatDate(iso: string) {
    return new Date(iso).toLocaleString('zh-TW', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit',
    })
  }

  onMount(async () => {
    try {
      const { data } = await apiClient.get<Contract[]>('/contracts')
      contracts = data
    } catch (err: unknown) {
      error = err instanceof Error ? err.message : '載入失敗'
    } finally {
      loading = false
    }
  })
</script>

<div>
  <div class="flex items-center justify-between mb-6">
    <div>
      <h1 class="text-2xl font-bold text-gray-900">合約列表</h1>
      {#if auth.user?.role === 'EMPLOYEE'}
        <p class="text-sm text-gray-500 mt-1">顯示您建立的合約（水平存取控制）</p>
      {:else}
        <p class="text-sm text-gray-500 mt-1">顯示全部合約</p>
      {/if}
    </div>
  </div>

  {#if loading}
    <div class="flex items-center justify-center py-20">
      <div class="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
    </div>
  {:else if error}
    <div class="bg-red-50 border border-red-200 rounded-xl p-5 text-red-700 text-sm">
      {error}
    </div>
  {:else if contracts.length === 0}
    <div class="text-center py-20 text-gray-400">
      <p class="text-lg">尚無合約</p>
    </div>
  {:else}
    <div class="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-gray-200 bg-gray-50">
            <th class="text-left px-5 py-3.5 font-semibold text-gray-700">合約名稱</th>
            <th class="text-left px-5 py-3.5 font-semibold text-gray-700">狀態</th>
            <th class="text-left px-5 py-3.5 font-semibold text-gray-700">版本</th>
            <th class="text-left px-5 py-3.5 font-semibold text-gray-700">建立時間</th>
          </tr>
        </thead>
        <tbody>
          {#each contracts as contract}
            <tr
              class="border-b border-gray-100 last:border-0 hover:bg-gray-50 cursor-pointer transition-colors"
              onclick={() => goto(`/contracts/${contract.id}`)}
            >
              <td class="px-5 py-4 font-medium text-gray-900">{contract.title}</td>
              <td class="px-5 py-4">
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium {STATUS_CLASS[contract.status]}">
                  {STATUS_LABEL[contract.status]}
                </span>
              </td>
              <td class="px-5 py-4 text-gray-500">v{contract.currentVersionNumber}</td>
              <td class="px-5 py-4 text-gray-500">{formatDate(contract.createdAt)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</div>
