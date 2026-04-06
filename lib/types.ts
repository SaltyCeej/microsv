export type SPVStatus = 'draft' | 'open' | 'closed'
export type LPStatus = 'pending' | 'signed'
export type DocType = 'subscription' | 'sideletter' | 'wire'

export interface User {
  id: string
  email: string
  name: string
  entity_name: string
  created_at: string
}

export interface SPV {
  id: string
  user_id: string
  name: string
  company: string
  state: string
  round: string
  series_label: string
  target: number
  committed: number
  price_per_share: number
  status: SPVStatus
  close_date: string
  lead_name: string
  lead_entity: string
  created_at: string
  lps?: LP[]
  lp_count?: number
  wired_total?: number
}

export interface LP {
  id: string
  spv_id: string
  name: string
  email: string
  amount: number
  status: LPStatus
  wired: boolean
  created_at: string
}

export interface Document {
  id: string
  spv_id: string
  lp_id: string
  type: DocType
  storage_path: string
  generated_at: string
}

export interface CreateSPVInput {
  name: string
  company: string
  state: string
  round: string
  series_label: string
  target: number
  price_per_share: number
  close_date: string
  lead_name: string
  lead_entity: string
}

export interface CreateLPInput {
  name: string
  email: string
  amount: number
}

export interface GenerateDocInput {
  spv_id: string
  lp_id: string
  doc_type: DocType
}

export interface ApiError {
  error: string
}
