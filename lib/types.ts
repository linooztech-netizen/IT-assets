export type Role = 'admin' | 'manager' | 'oe'
export type AssetStatus = 'working' | 'damaged' | 'under_repair' | 'retired'
export type AuditStatus = 'pending' | 'in_progress' | 'completed'
export type AuditCondition = 'working' | 'damaged' | 'missing' | 'under_repair'

export interface Store {
  id: string
  name: string
  code: string
  location: string | null
  created_at: string
}

export interface Profile {
  id: string
  name: string
  role: Role
  store_id: string | null
  created_at: string
  store?: Store
  email?: string
}

export interface AssetCategory {
  id: string
  name: string
  icon: string
  created_at: string
}

export interface Asset {
  id: string
  serial_number: string
  name: string | null
  category_id: string
  store_id: string
  status: AssetStatus
  added_by: string | null
  notes: string | null
  purchase_date: string | null
  created_at: string
  updated_at: string
  category?: AssetCategory
  store?: Store
  added_by_profile?: Profile
}

export interface Audit {
  id: string
  store_id: string
  conducted_by: string | null
  week_start: string
  week_end: string
  status: AuditStatus
  notes: string | null
  created_at: string
  completed_at: string | null
  store?: Store
  conducted_by_profile?: Profile
  audit_items?: AuditItem[]
  _count?: { audit_items: number }
}

export interface AuditItem {
  id: string
  audit_id: string
  asset_id: string
  condition: AuditCondition
  notes: string | null
  checked_by: string | null
  checked_at: string
  asset?: Asset
}

export interface AssetSummary {
  store_id: string
  store_name: string
  store_code: string
  category: string
  status: AssetStatus
  total: number
}

export const ASSET_STATUS_LABELS: Record<AssetStatus, string> = {
  working: 'Working',
  damaged: 'Damaged',
  under_repair: 'Under Repair',
  retired: 'Retired',
}

export const ASSET_STATUS_COLORS: Record<AssetStatus, string> = {
  working: 'bg-green-100 text-green-800',
  damaged: 'bg-red-100 text-red-800',
  under_repair: 'bg-yellow-100 text-yellow-800',
  retired: 'bg-gray-100 text-gray-600',
}

export const AUDIT_CONDITION_COLORS: Record<AuditCondition, string> = {
  working: 'bg-green-100 text-green-800',
  damaged: 'bg-red-100 text-red-800',
  missing: 'bg-purple-100 text-purple-800',
  under_repair: 'bg-yellow-100 text-yellow-800',
}

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Admin',
  manager: 'Manager',
  oe: 'Operations Executive',
}
