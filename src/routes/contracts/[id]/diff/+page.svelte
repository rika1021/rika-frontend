<script lang="ts">
  import { onMount } from 'svelte'
  import { page } from '$app/stores'
  import { diffLines } from 'diff'
  import apiClient from '$lib/apiClient'
  import type { ContractDetail, ContractVersion } from '$lib/types'

  const contractId = $derived($page.params.id)

  let contract = $state<ContractDetail | null>(null)
  let loading = $state(true)
  let fetchError = $state<string | null>(null)

  let selectedA = $state<number>(1)
  let selectedB = $state<number>(2)

  // ── Diff 計算 ───────────────────────────────────────────────────
  type DiffRow = {
    left: { text: string; type: 'equal' | 'removed' | 'empty' }
    right: { text: string; type: 'equal' | 'added' | 'empty' }
  }

  function buildSideBySideDiff(a: string, b: string): DiffRow[] {
    const changes = diffLines(a, b)
    const rows: DiffRow[] = []
    let removedQueue: string[] = []
    let addedQueue: string[] = []

    function getLines(value: string): string[] {
      const lines = value.split('\n')
      if (lines[lines.length - 1] === '') lines.pop()
      return lines
    }

    function flushQueues() {
      const maxLen = Math.max(removedQueue.length, addedQueue.length)
      for (let i = 0; i < maxLen; i++) {
        rows.push({
          left:
            removedQueue[i] !== undefined
              ? { text: removedQueue[i], type: 'removed' }
              : { text: '', type: 'empty' },
          right:
            addedQueue[i] !== undefined
              ? { text: addedQueue[i], type: 'added' }
              : { text: '', type: 'empty' },
        })
      }
      removedQueue = []
      addedQueue = []
    }

    for (const change of changes) {
      const lines = getLines(change.value)
      if (change.removed) {
        removedQueue.push(...lines)
      } else if (change.added) {
        addedQueue.push(...lines)
      } else {
        flushQueues()
        for (const line of lines) {
          rows.push({
            left: { text: line, type: 'equal' },
            right: { text: line, type: 'equal' },
          })
        }
      }
    }
    flushQueues()
    return rows
  }

  const versionA = $derived<ContractVersion | undefined>(
    contract?.versions.find((v) => v.versionNumber === selectedA),
  )
  const versionB = $derived<ContractVersion | undefined>(
    contract?.versions.find((v) => v.versionNumber === selectedB),
  )

  const diffRows = $derived<DiffRow[]>(
    versionA && versionB ? buildSideBySideDiff(versionA.content, versionB.content) : [],
  )

  const stats = $derived({
    added: diffRows.filter((r) => r.right.type === 'added').length,
    removed: diffRows.filter((r) => r.left.type === 'removed').length,
  })

  onMount(async () => {
    try {
      const { data } = await apiClient.get<ContractDetail>(`/contracts/${contractId}`)
      contract = data
      if (data.versions.length >= 2) {
        selectedA = data.versions[data.versions.length - 2].versionNumber
        selectedB = data.versions[data.versions.length - 1].versionNumber
      } else if (data.versions.length === 1) {
        selectedA = data.versions[0].versionNumber
        selectedB = data.versions[0].versionNumber
      }
    } catch (err: unknown) {
      fetchError = err instanceof Error ? err.message : '載入失敗'
    } finally {
      loading = false
    }
  })
</script>

<div>
  <a href="/contracts/{contractId}" class="inline-flex items-center text-sm text-gray-500 hover:text-blue-600 mb-6 transition-colors">
    ← 返回合約詳情
  </a>

  {#if loading}
    <div class="flex items-center justify-center py-20">
      <div class="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
    </div>
  {:else if fetchError}
    <div class="bg-red-50 border border-red-200 rounded-xl p-6 text-red-700 text-sm">{fetchError}</div>
  {:else if contract}
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-gray-900">{contract.title}</h1>
      <p class="text-sm text-gray-500 mt-1">版本差異對比</p>
    </div>

    {#if contract.versions.length < 2}
      <div class="bg-yellow-50 border border-yellow-200 rounded-xl p-6 text-yellow-800 text-sm">
        此合約目前只有一個版本，無法進行差異對比。
      </div>
    {:else}
      <!-- 版本選擇器 -->
      <div class="bg-white rounded-xl border border-gray-200 p-5 mb-4 flex items-center gap-4 flex-wrap">
        <div class="flex items-center gap-2">
          <span class="text-sm text-gray-500 w-12">基準：</span>
          <select
            bind:value={selectedA}
            class="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {#each contract.versions as v}
              <option value={v.versionNumber}>
                v{v.versionNumber}{v.changeSummary ? ` — ${v.changeSummary}` : ''}
              </option>
            {/each}
          </select>
        </div>
        <span class="text-gray-400">→</span>
        <div class="flex items-center gap-2">
          <span class="text-sm text-gray-500 w-12">對比：</span>
          <select
            bind:value={selectedB}
            class="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {#each contract.versions as v}
              <option value={v.versionNumber}>
                v{v.versionNumber}{v.changeSummary ? ` — ${v.changeSummary}` : ''}
              </option>
            {/each}
          </select>
        </div>
        <div class="flex items-center gap-3 ml-auto text-xs">
          <span class="px-2 py-0.5 bg-red-100 text-red-700 rounded font-mono">-{stats.removed} 行</span>
          <span class="px-2 py-0.5 bg-green-100 text-green-700 rounded font-mono">+{stats.added} 行</span>
        </div>
      </div>

      {#if selectedA === selectedB}
        <div class="bg-gray-50 border border-gray-200 rounded-xl p-6 text-center text-gray-500 text-sm">
          請選擇不同的版本進行比較
        </div>
      {:else}
        <!-- 並排 Diff 檢視 -->
        <div class="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <!-- 欄位標題 -->
          <div class="grid grid-cols-2 border-b border-gray-200">
            <div class="px-4 py-2.5 bg-red-50 text-sm font-semibold text-red-700 border-r border-gray-200">
              版本 v{selectedA}
            </div>
            <div class="px-4 py-2.5 bg-green-50 text-sm font-semibold text-green-700">
              版本 v{selectedB}
            </div>
          </div>

          <!-- Diff 行 -->
          <div class="font-mono text-xs overflow-x-auto">
            {#each diffRows as row, i}
              <div class="grid grid-cols-2">
                <!-- 左欄 -->
                <div class="border-r border-gray-200 px-4 py-0.5 whitespace-pre min-h-[1.5rem]
                  {row.left.type === 'removed' ? 'bg-red-50 text-red-800' :
                   row.left.type === 'empty' ? 'bg-gray-50 text-gray-300' :
                   'text-gray-700'}">
                  {#if row.left.type === 'removed'}
                    <span class="select-none text-red-400 mr-1">−</span>
                  {:else if row.left.type === 'equal'}
                    <span class="select-none text-gray-300 mr-1"> </span>
                  {/if}
                  {row.left.text}
                </div>
                <!-- 右欄 -->
                <div class="px-4 py-0.5 whitespace-pre min-h-[1.5rem]
                  {row.right.type === 'added' ? 'bg-green-50 text-green-800' :
                   row.right.type === 'empty' ? 'bg-gray-50 text-gray-300' :
                   'text-gray-700'}">
                  {#if row.right.type === 'added'}
                    <span class="select-none text-green-400 mr-1">+</span>
                  {:else if row.right.type === 'equal'}
                    <span class="select-none text-gray-300 mr-1"> </span>
                  {/if}
                  {row.right.text}
                </div>
              </div>
              {#if i < diffRows.length - 1}
                <div class="border-t border-gray-100 col-span-2"></div>
              {/if}
            {/each}
          </div>
        </div>
      {/if}
    {/if}
  {/if}
</div>
