import { neon } from '@neondatabase/serverless'

function sql() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL environment variable is not set. Please add it in your Vercel project settings.')
  }
  return neon(process.env.DATABASE_URL)
}

// ─── Users ───────────────────────────────────────────────────────────────────

export const Users = {
  async all() {
    const db = sql()
    return db`SELECT * FROM users ORDER BY created_at`
  },
  async find(id: string) {
    const db = sql()
    const rows = await db`SELECT * FROM users WHERE id = ${id}`
    return rows[0] ?? null
  },
  async findByEmail(email: string) {
    const db = sql()
    const rows = await db`SELECT * FROM users WHERE lower(email) = ${email.toLowerCase()}`
    return rows[0] ?? null
  },
  async insert(user: {
    id: string; name: string; email: string; password_hash: string;
    role: string; store_id: string | null; created_at: string
  }) {
    const db = sql()
    await db`
      INSERT INTO users (id, name, email, password_hash, role, store_id, created_at)
      VALUES (${user.id}, ${user.name}, ${user.email}, ${user.password_hash},
              ${user.role}, ${user.store_id}, ${user.created_at})`
  },
  async update(id: string, patch: { name?: string; role?: string; store_id?: string | null }) {
    const db = sql()
    const { name, role, store_id } = patch
    if (name !== undefined) await db`UPDATE users SET name = ${name} WHERE id = ${id}`
    if (role !== undefined) await db`UPDATE users SET role = ${role} WHERE id = ${id}`
    if (store_id !== undefined) await db`UPDATE users SET store_id = ${store_id} WHERE id = ${id}`
  },
}

// ─── Stores ──────────────────────────────────────────────────────────────────

export const Stores = {
  async all() {
    const db = sql()
    return db`SELECT * FROM stores ORDER BY name`
  },
  async find(id: string) {
    const db = sql()
    const rows = await db`SELECT * FROM stores WHERE id = ${id}`
    return rows[0] ?? null
  },
  async findByCode(code: string) {
    const db = sql()
    const rows = await db`SELECT * FROM stores WHERE code = ${code}`
    return rows[0] ?? null
  },
  async insert(store: { id: string; name: string; code: string; location: string | null; created_at: string }) {
    const db = sql()
    await db`
      INSERT INTO stores (id, name, code, location, created_at)
      VALUES (${store.id}, ${store.name}, ${store.code}, ${store.location}, ${store.created_at})`
  },
  async update(id: string, patch: { name?: string; code?: string; location?: string | null }) {
    const db = sql()
    if (patch.name !== undefined) await db`UPDATE stores SET name = ${patch.name} WHERE id = ${id}`
    if (patch.code !== undefined) await db`UPDATE stores SET code = ${patch.code} WHERE id = ${id}`
    if (patch.location !== undefined) await db`UPDATE stores SET location = ${patch.location} WHERE id = ${id}`
  },
  async delete(id: string) {
    const db = sql()
    await db`DELETE FROM stores WHERE id = ${id}`
  },
}

// ─── Categories ──────────────────────────────────────────────────────────────

export const Categories = {
  async all() {
    const db = sql()
    return db`SELECT * FROM asset_categories ORDER BY name`
  },
  async find(id: string) {
    const db = sql()
    const rows = await db`SELECT * FROM asset_categories WHERE id = ${id}`
    return rows[0] ?? null
  },
  async count() {
    const db = sql()
    const rows = await db`SELECT count(*)::int as n FROM asset_categories`
    return rows[0]?.n ?? 0
  },
  async insertMany(cats: { id: string; name: string; icon: string; created_at: string }[]) {
    const db = sql()
    for (const c of cats) {
      await db`INSERT INTO asset_categories (id, name, icon, created_at)
               VALUES (${c.id}, ${c.name}, ${c.icon}, ${c.created_at})
               ON CONFLICT DO NOTHING`
    }
  },
}

// ─── Assets ──────────────────────────────────────────────────────────────────

export const Assets = {
  async query(opts: {
    search?: string; store_id?: string; category_id?: string;
    status?: string; page: number; page_size: number; only_store?: string
  }) {
    const db = sql()
    const offset = opts.page * opts.page_size

    let rows = await db`
      SELECT a.*,
             row_to_json(c) as category,
             row_to_json(s) as store
      FROM assets a
      JOIN asset_categories c ON c.id = a.category_id
      JOIN stores s ON s.id = a.store_id
      WHERE 1=1
        AND (${opts.only_store ?? null}::uuid IS NULL OR a.store_id = ${opts.only_store ?? null}::uuid)
        AND (${opts.search ?? null} IS NULL OR a.serial_number ILIKE ${'%' + (opts.search ?? '') + '%'})
        AND (${opts.store_id ?? null}::uuid IS NULL OR a.store_id = ${opts.store_id ?? null}::uuid)
        AND (${opts.category_id ?? null}::uuid IS NULL OR a.category_id = ${opts.category_id ?? null}::uuid)
        AND (${opts.status ?? null} IS NULL OR a.status = ${opts.status ?? null})
      ORDER BY a.updated_at DESC
      LIMIT ${opts.page_size} OFFSET ${offset}`

    const countRows = await db`
      SELECT count(*)::int as n FROM assets a
      WHERE 1=1
        AND (${opts.only_store ?? null}::uuid IS NULL OR a.store_id = ${opts.only_store ?? null}::uuid)
        AND (${opts.search ?? null} IS NULL OR a.serial_number ILIKE ${'%' + (opts.search ?? '') + '%'})
        AND (${opts.store_id ?? null}::uuid IS NULL OR a.store_id = ${opts.store_id ?? null}::uuid)
        AND (${opts.category_id ?? null}::uuid IS NULL OR a.category_id = ${opts.category_id ?? null}::uuid)
        AND (${opts.status ?? null} IS NULL OR a.status = ${opts.status ?? null})`

    return { data: rows, total: countRows[0]?.n ?? 0 }
  },
  async find(id: string) {
    const db = sql()
    const rows = await db`SELECT * FROM assets WHERE id = ${id}`
    return rows[0] ?? null
  },
  async findBySerial(sn: string) {
    const db = sql()
    const rows = await db`SELECT * FROM assets WHERE serial_number = ${sn}`
    return rows[0] ?? null
  },
  async allForStore(store_id: string) {
    const db = sql()
    return db`
      SELECT a.*, row_to_json(c) as category
      FROM assets a
      JOIN asset_categories c ON c.id = a.category_id
      WHERE a.store_id = ${store_id} AND a.status != 'retired'
      ORDER BY a.created_at`
  },
  async allSimple() {
    const db = sql()
    return db`SELECT store_id, status, category_id FROM assets`
  },
  async insert(a: {
    id: string; serial_number: string; name: string | null; category_id: string;
    store_id: string; status: string; added_by: string | null; notes: string | null;
    purchase_date: string | null; created_at: string; updated_at: string
  }) {
    const db = sql()
    await db`
      INSERT INTO assets (id, serial_number, name, category_id, store_id, status,
                          added_by, notes, purchase_date, created_at, updated_at)
      VALUES (${a.id}, ${a.serial_number}, ${a.name}, ${a.category_id}, ${a.store_id},
              ${a.status}, ${a.added_by}, ${a.notes}, ${a.purchase_date}, ${a.created_at}, ${a.updated_at})`
  },
  async update(id: string, patch: Record<string, unknown>) {
    const db = sql()
    const now = new Date().toISOString()
    const { serial_number, name, category_id, store_id, status, notes, purchase_date } = patch as any
    await db`UPDATE assets SET
      serial_number = COALESCE(${serial_number ?? null}, serial_number),
      name          = ${name ?? null},
      category_id   = COALESCE(${category_id ?? null}::uuid, category_id),
      store_id      = COALESCE(${store_id ?? null}::uuid, store_id),
      status        = COALESCE(${status ?? null}, status),
      notes         = ${notes ?? null},
      purchase_date = ${purchase_date ?? null},
      updated_at    = ${now}
    WHERE id = ${id}`
  },
  async delete(id: string) {
    const db = sql()
    await db`DELETE FROM assets WHERE id = ${id}`
  },
}

// ─── Audits ──────────────────────────────────────────────────────────────────

export const Audits = {
  async query(opts: { store_id?: string; status?: string; only_store?: string }) {
    const db = sql()
    return db`
      SELECT a.*,
             row_to_json(s) as store,
             json_build_object('id', p.id, 'name', p.name) as conducted_by_profile
      FROM audits a
      JOIN stores s ON s.id = a.store_id
      LEFT JOIN users p ON p.id = a.conducted_by
      WHERE 1=1
        AND (${opts.only_store ?? null}::uuid IS NULL OR a.store_id = ${opts.only_store ?? null}::uuid)
        AND (${opts.store_id ?? null}::uuid IS NULL OR a.store_id = ${opts.store_id ?? null}::uuid)
        AND (${opts.status ?? null} IS NULL OR a.status = ${opts.status ?? null})
      ORDER BY a.created_at DESC`
  },
  async find(id: string) {
    const db = sql()
    const rows = await db`
      SELECT a.*,
             row_to_json(s) as store,
             json_build_object('id', p.id, 'name', p.name) as conducted_by_profile
      FROM audits a
      JOIN stores s ON s.id = a.store_id
      LEFT JOIN users p ON p.id = a.conducted_by
      WHERE a.id = ${id}`
    return rows[0] ?? null
  },
  async insert(a: {
    id: string; store_id: string; conducted_by: string; week_start: string;
    week_end: string; status: string; notes: null; created_at: string; completed_at: null
  }) {
    const db = sql()
    await db`
      INSERT INTO audits (id, store_id, conducted_by, week_start, week_end,
                          status, notes, created_at, completed_at)
      VALUES (${a.id}, ${a.store_id}, ${a.conducted_by}, ${a.week_start}, ${a.week_end},
              ${a.status}, ${a.notes}, ${a.created_at}, ${a.completed_at})`
  },
  async update(id: string, patch: { status?: string; completed_at?: string | null }) {
    const db = sql()
    if (patch.status) await db`UPDATE audits SET status = ${patch.status} WHERE id = ${id}`
    if (patch.completed_at !== undefined) {
      await db`UPDATE audits SET completed_at = ${patch.completed_at} WHERE id = ${id}`
    }
  },
}

// ─── Audit Items ─────────────────────────────────────────────────────────────

export const AuditItems = {
  async forAudit(audit_id: string) {
    const db = sql()
    return db`SELECT * FROM audit_items WHERE audit_id = ${audit_id}`
  },
  async upsertMany(items: {
    id: string; audit_id: string; asset_id: string; condition: string;
    notes: string | null; checked_by: string | null; checked_at: string
  }[]) {
    const db = sql()
    for (const item of items) {
      await db`
        INSERT INTO audit_items (id, audit_id, asset_id, condition, notes, checked_by, checked_at)
        VALUES (${item.id}, ${item.audit_id}, ${item.asset_id}, ${item.condition},
                ${item.notes}, ${item.checked_by}, ${item.checked_at})
        ON CONFLICT (audit_id, asset_id) DO UPDATE SET
          condition  = EXCLUDED.condition,
          notes      = EXCLUDED.notes,
          checked_by = EXCLUDED.checked_by,
          checked_at = EXCLUDED.checked_at`
    }
  },
}
