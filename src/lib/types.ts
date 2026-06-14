export type Role = 'EMPLOYEE' | 'LEGAL' | 'MANAGER'
export type ContractStatus = 'DRAFT' | 'PENDING' | 'READY' | 'SIGNED'

export interface User {
  id: string
  name: string
  email: string
  role: Role
}

export interface ContractVersion {
  id: string
  versionNumber: number
  content: string
  aiSummary: string | null
  changeSummary: string | null
  contractId: string
  authorId: string
  createdAt: string
}

export interface ApprovalLog {
  id: string
  fromStatus: ContractStatus
  toStatus: ContractStatus
  comment: string | null
  contractId: string
  operatorId: string
  createdAt: string
}

export interface Contract {
  id: string
  title: string
  currentVersionNumber: number
  status: ContractStatus
  creatorId: string
  createdAt: string
  updatedAt: string
}

export interface ContractDetail extends Contract {
  versions: ContractVersion[]
  approvalLogs: ApprovalLog[]
}
