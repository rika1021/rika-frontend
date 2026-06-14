<script lang="ts">
  import { onMount } from 'svelte'
  import { page } from '$app/stores'
  import { goto } from '$app/navigation'
  import apiClient from '$lib/apiClient'
  import { auth } from '$lib/auth.svelte'
  import { createFormManager } from '$lib/formManager.svelte'
  import type { ContractDetail, ContractStatus } from '$lib/types'

  const contractId = $derived($page.params.id)

  let contract = $state<ContractDetail | null>(null)
  let loading = $state(true)
  let fetchError = $state<string | null>(null)

  // 各操作的 form manager（獨立管理 loading/error 狀態）
  const submitForm = createFormManager()
  const approveForm = createFormManager()
  const rejectForm = createFormManager()
  const signForm = createFormManager()

  let rejectComment = $state('')
  let signComment = $state('')

  // ── 狀態機步驟定義 ────────────────────────────────────────────
  const STEPS: { key: ContractStatus; label: string }[] = [
    { key: 'DRAFT', label: '草稿' },
    { key: 'PENDING', label: '審核中' },
    { key: 'READY', label: '待簽核' },
    { key: 'SIGNED', label: '已簽核' },
  ]

  const STATUS_LABEL: Record<ContractStatus, string> = {
    DRAFT: '草稿', PENDING: '審核中', READY: '待簽核', SIGNED: '已簽核',
  }

  const STATUS_CLASS: Record<ContractStatus, string> = {
    DRAFT: 'bg-gray-100 text-gray-700',
    PENDING: 'bg-yellow-100 text-yellow-800',
    READY: 'bg-blue-100 text-blue-800',
    SIGNED: 'bg-green-100 text-green-800',
  }

  // ── 計算操作按鈕顯示 ───────────────────────────────────────────
  const canSubmit = $derived(
    auth.user?.role === 'EMPLOYEE' &&
    contract?.status === 'DRAFT' &&
    auth.user?.id === contract?.creatorId,
  )
  const canReview = $derived(auth.user?.role === 'LEGAL' && contract?.status === 'PENDING')
  const canSign = $derived(auth.user?.role === 'MANAGER' && contract?.status === 'READY')

  // AI 摘要取最新版本（按 versionNumber 最大值）
  const latestVersion = $derived(
    contract?.versions.length
      ? contract.versions[contract.versions.length - 1]
      : null,
  )

  const currentStepIdx = $derived(
    contract ? STEPS.findIndex((s) => s.key === contract!.status) : 0,
  )

  function formatDate(iso: string) {
    return new Date(iso).toLocaleString('zh-TW', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit',
    })
  }

  async function loadContract() {
    loading = true
    fetchError = null
    try {
      const { data } = await apiClient.get<ContractDetail>(`/contracts/${contractId}`)
      contract = data
    } catch (err: unknown) {
      fetchError = err instanceof Error ? err.message : '載入失敗'
    } finally {
      loading = false
    }
  }

  onMount(loadContract)

  // ── 操作：提交審核（DRAFT → PENDING）─────────────────────────
  async function handleSubmit() {
    if (!contract) return
    const result = await submitForm.submit(() =>
      apiClient.post(`/contracts/${contractId}/submit`, {
        currentVersionNumber: contract!.currentVersionNumber,
      }),
    )
    if (result) await loadContract()
  }

  // ── 操作：法務通過（PENDING → READY）─────────────────────────
  async function handleApprove() {
    if (!contract) return
    const result = await approveForm.submit(() =>
      apiClient.post(`/contracts/${contractId}/review`, {
        action: 'approve',
        currentVersionNumber: contract!.currentVersionNumber,
      }),
    )
    if (result) await loadContract()
  }

  // ── 操作：法務駁回（PENDING → DRAFT）─────────────────────────
  async function handleReject() {
    if (!contract || !rejectComment.trim()) return
    const result = await rejectForm.submit(() =>
      apiClient.post(`/contracts/${contractId}/review`, {
        action: 'reject',
        comment: rejectComment,
        currentVersionNumber: contract!.currentVersionNumber,
      }),
    )
    if (result) {
      rejectComment = ''
      await loadContract()
    }
  }

  // ── 操作：主管簽核（READY → SIGNED）──────────────────────────
  async function handleSign() {
    if (!contract) return
    const result = await signForm.submit(() =>
      apiClient.post(`/contracts/${contractId}/sign`, {
        comment: signComment || undefined,
        currentVersionNumber: contract!.currentVersionNumber,
      }),
    )
    if (result) {
      signComment = ''
      await loadContract()
    }
  }
</script>

<div>
  <!-- 返回按鈕 -->
  <a href="/contracts" class="inline-flex items-center text-sm text-gray-500 hover:text-blue-600 mb-6 transition-colors">
    ← 返回合約列表
  </a>

  {#if loading}
    <div class="flex items-center justify-center py-20">
      <div class="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
    </div>
  {:else if fetchError}
    <div class="bg-red-50 border border-red-200 rounded-xl p-6 text-red-700">
      <p class="font-semibold mb-1">載入失敗</p>
      <p class="text-sm">{fetchError}</p>
    </div>
  {:else if contract}
    <!-- 標題 & 狀態 -->
    <div class="flex items-start justify-between mb-8">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">{contract.title}</h1>
        <p class="text-sm text-gray-500 mt-1">建立於 {formatDate(contract.createdAt)}</p>
      </div>
      <span class="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold {STATUS_CLASS[contract.status]}">
        {STATUS_LABEL[contract.status]}
      </span>
    </div>

    <!-- 進度條時間軸 -->
    <div class="bg-white rounded-xl border border-gray-200 p-6 mb-6">
      <h2 class="text-sm font-semibold text-gray-700 mb-5">審核進度</h2>
      <div class="flex items-center w-full">
        {#each STEPS as step, i}
          {#if i > 0}
            <div class="flex-1 h-1 {i <= currentStepIdx ? 'bg-blue-500' : 'bg-gray-200'} transition-colors"></div>
          {/if}
          <div class="flex flex-col items-center shrink-0">
            <div class="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-all
              {i < currentStepIdx ? 'bg-blue-500 text-white' :
               i === currentStepIdx ? 'bg-blue-600 text-white ring-4 ring-blue-200' :
               'bg-gray-200 text-gray-400'}">
              {#if i < currentStepIdx}✓{:else}{i + 1}{/if}
            </div>
            <span class="mt-2 text-xs whitespace-nowrap
              {i === currentStepIdx ? 'font-semibold text-blue-700' : i < currentStepIdx ? 'text-blue-500' : 'text-gray-400'}">
              {step.label}
            </span>
          </div>
        {/each}
      </div>
    </div>

    <!-- AI 摘要 -->
    <div class="bg-white rounded-xl border border-gray-200 p-6 mb-6">
      <h2 class="text-sm font-semibold text-gray-700 mb-3">AI 風險摘要</h2>
      {#if latestVersion?.aiSummary}
        <div class="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4">
          <div class="flex items-center gap-2 mb-2">
            <span class="text-blue-600 text-sm font-medium">✦ Gemini AI 分析</span>
            <span class="text-xs text-gray-500">v{latestVersion.versionNumber}</span>
          </div>
          <p class="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{latestVersion.aiSummary}</p>
        </div>
      {:else}
        <p class="text-sm text-gray-400 italic">摘要產生中... (合約提交後由 AI 自動分析)</p>
      {/if}
    </div>

    <!-- 版本列表 & Diff 連結 -->
    <div class="bg-white rounded-xl border border-gray-200 p-6 mb-6">
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-sm font-semibold text-gray-700">版本歷史</h2>
        {#if contract.versions.length >= 2}
          <a
            href="/contracts/{contract.id}/diff"
            class="text-xs text-blue-600 hover:text-blue-700 font-medium"
          >
            查看版本差異 →
          </a>
        {/if}
      </div>
      <div class="space-y-2">
        {#each [...contract.versions].reverse() as version}
          <div class="flex items-center justify-between py-2.5 border-b border-gray-100 last:border-0">
            <div>
              <span class="text-sm font-medium text-gray-800">版本 v{version.versionNumber}</span>
              {#if version.changeSummary}
                <span class="ml-2 text-sm text-gray-500">— {version.changeSummary}</span>
              {/if}
            </div>
            <span class="text-xs text-gray-400">{formatDate(version.createdAt)}</span>
          </div>
        {/each}
      </div>
    </div>

    <!-- 操作按鈕區 -->
    {#if contract.status !== 'SIGNED'}
      <div class="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <h2 class="text-sm font-semibold text-gray-700 mb-4">操作</h2>

        <!-- EMPLOYEE: 提交審核 -->
        {#if canSubmit}
          <div>
            <button
              onclick={handleSubmit}
              disabled={submitForm.isLoading}
              class="px-5 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitForm.isLoading ? '提交中...' : '提交審核'}
            </button>
            {#if submitForm.error}
              <p class="mt-2 text-sm text-red-600">{submitForm.error}</p>
            {/if}
          </div>
        {/if}

        <!-- LEGAL: 通過 / 駁回 -->
        {#if canReview}
          <div class="space-y-4">
            <div class="flex gap-3">
              <button
                onclick={handleApprove}
                disabled={approveForm.isLoading}
                class="px-5 py-2.5 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {approveForm.isLoading ? '處理中...' : '通過審閱'}
              </button>
            </div>
            {#if approveForm.error}
              <p class="text-sm text-red-600">{approveForm.error}</p>
            {/if}
            <div class="border-t border-gray-100 pt-4">
              <label for="reject-comment" class="block text-sm font-medium text-gray-700 mb-1.5">駁回原因（必填）</label>
              <textarea
                id="reject-comment"
                bind:value={rejectComment}
                rows="2"
                placeholder="請說明駁回原因..."
                class="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-red-400 focus:border-transparent"
              ></textarea>
              <button
                onclick={handleReject}
                disabled={rejectForm.isLoading || !rejectComment.trim()}
                class="mt-2 px-5 py-2.5 bg-red-600 text-white text-sm font-semibold rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {rejectForm.isLoading ? '處理中...' : '駁回'}
              </button>
              {#if rejectForm.error}
                <p class="mt-2 text-sm text-red-600">{rejectForm.error}</p>
              {/if}
            </div>
          </div>
        {/if}

        <!-- MANAGER: 簽核 -->
        {#if canSign}
          <div>
            <label for="sign-comment" class="block text-sm font-medium text-gray-700 mb-1.5">簽核備註（選填）</label>
            <textarea
              id="sign-comment"
              bind:value={signComment}
              rows="2"
              placeholder="簽核備註..."
              class="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent mb-3"
            ></textarea>
            <button
              onclick={handleSign}
              disabled={signForm.isLoading}
              class="px-5 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {signForm.isLoading ? '簽核中...' : '簽核確認'}
            </button>
            {#if signForm.error}
              <p class="mt-2 text-sm text-red-600">{signForm.error}</p>
            {/if}
          </div>
        {/if}

        <!-- 當前角色無操作權限 -->
        {#if !canSubmit && !canReview && !canSign}
          <p class="text-sm text-gray-400">目前無可執行的操作（角色或合約狀態不符）</p>
        {/if}
      </div>
    {:else}
      <div class="bg-green-50 border border-green-200 rounded-xl p-5 mb-6 flex items-center gap-3">
        <span class="text-green-600 text-xl">✓</span>
        <div>
          <p class="text-sm font-semibold text-green-800">合約已完成簽核</p>
          <p class="text-xs text-green-700 mt-0.5">此合約已鎖定，任何角色皆無法修改或提交新版本</p>
        </div>
      </div>
    {/if}

    <!-- 審核歷史（ApprovalLog 時間線）-->
    <div class="bg-white rounded-xl border border-gray-200 p-6">
      <h2 class="text-sm font-semibold text-gray-700 mb-4">審計追蹤</h2>
      {#if contract.approvalLogs.length === 0}
        <p class="text-sm text-gray-400">尚無審核記錄</p>
      {:else}
        <div class="relative">
          <div class="absolute left-3.5 top-0 bottom-0 w-px bg-gray-200"></div>
          <div class="space-y-5">
            {#each contract.approvalLogs as log}
              <div class="flex gap-4 relative">
                <div class="w-7 h-7 rounded-full bg-blue-100 border-2 border-blue-300 flex items-center justify-center shrink-0 z-10">
                  <div class="w-2 h-2 rounded-full bg-blue-500"></div>
                </div>
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="text-sm font-medium text-gray-800">
                      {STATUS_LABEL[log.fromStatus]} → {STATUS_LABEL[log.toStatus]}
                    </span>
                  </div>
                  {#if log.comment}
                    <p class="text-sm text-gray-600 mt-0.5">"{log.comment}"</p>
                  {/if}
                  <p class="text-xs text-gray-400 mt-1">{formatDate(log.createdAt)}</p>
                </div>
              </div>
            {/each}
          </div>
        </div>
      {/if}
    </div>
  {/if}
</div>
