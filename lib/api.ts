import type {
  SPV,
  LP,
  CreateSPVInput,
  CreateLPInput,
  GenerateDocInput,
  ApiError,
} from './types'

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const method = (options?.method ?? 'GET').toUpperCase()
  const hasBody = method !== 'GET' && method !== 'DELETE' && method !== 'HEAD'
  const res = await fetch(path, {
    ...options,
    headers: {
      ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
      ...options?.headers,
    },
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => ({ error: res.statusText }))) as ApiError
    throw new Error(body.error ?? res.statusText)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export const getSPVs = () =>
  request<SPV[]>('/api/spvs')

export const getSPV = (id: string) =>
  request<SPV>(`/api/spvs/${id}`)

export const createSPV = (input: CreateSPVInput) =>
  request<SPV>('/api/spvs', { method: 'POST', body: JSON.stringify(input) })

export const updateSPV = (id: string, updates: Partial<SPV>) =>
  request<SPV>(`/api/spvs/${id}`, { method: 'PATCH', body: JSON.stringify(updates) })

export const deleteSPV = (id: string) =>
  request<void>(`/api/spvs/${id}`, { method: 'DELETE' })

export const getLPs = (spvId: string) =>
  request<LP[]>(`/api/spvs/${spvId}/lps`)

export const createLP = (spvId: string, input: CreateLPInput) =>
  request<LP>(`/api/spvs/${spvId}/lps`, { method: 'POST', body: JSON.stringify(input) })

export const deleteLP = (id: string) =>
  request<void>(`/api/lps/${id}`, { method: 'DELETE' })

export const toggleSigned = (id: string) =>
  request<LP>(`/api/lps/${id}/toggle-signed`, { method: 'POST' })

export const toggleWired = (id: string) =>
  request<LP>(`/api/lps/${id}/toggle-wired`, { method: 'POST' })

export const generateDoc = (input: GenerateDocInput) =>
  request<{ url: string }>('/api/docs/generate', {
    method: 'POST',
    body: JSON.stringify(input),
  })

export const inviteLP = (lpId: string) =>
  request<{ success: boolean }>('/api/email/invite', {
    method: 'POST',
    body: JSON.stringify({ lp_id: lpId }),
  })
