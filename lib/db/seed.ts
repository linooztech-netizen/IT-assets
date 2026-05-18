import { v4 as uuid } from 'uuid'
import bcrypt from 'bcryptjs'
import { Categories, Users } from './index'

export async function seedIfEmpty() {
  // Seed categories
  const catCount = await Categories.count()
  if (catCount === 0) {
    const now = new Date().toISOString()
    await Categories.insertMany([
      { id: uuid(), name: 'PDA Scanner',        icon: 'scan-barcode',  created_at: now },
      { id: uuid(), name: 'Desktop',             icon: 'monitor',       created_at: now },
      { id: uuid(), name: 'Laptop',              icon: 'laptop',        created_at: now },
      { id: uuid(), name: 'Charging Port',       icon: 'zap',           created_at: now },
      { id: uuid(), name: 'Handheld Scanner',    icon: 'scan-line',     created_at: now },
      { id: uuid(), name: 'Scanning Printer',    icon: 'printer',       created_at: now },
      { id: uuid(), name: 'Barcode Printer',     icon: 'printer',       created_at: now },
      { id: uuid(), name: 'Network Switch',      icon: 'network',       created_at: now },
      { id: uuid(), name: 'UPS / Power Backup',  icon: 'battery',       created_at: now },
      { id: uuid(), name: 'Other',               icon: 'package',       created_at: now },
    ])
  }

  // Seed default admin
  const existing = await Users.findByEmail('admin@itassets.local')
  if (!existing) {
    const hash = bcrypt.hashSync('Admin@1234', 10)
    await Users.insert({
      id: uuid(),
      name: 'Administrator',
      email: 'admin@itassets.local',
      password_hash: hash,
      role: 'admin',
      store_id: null,
      created_at: new Date().toISOString(),
    })
  }
}
