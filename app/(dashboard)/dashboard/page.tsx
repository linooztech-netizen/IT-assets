'use client'

import { useEffect, useState } from 'react'
import StatsCard from '@/components/dashboard/StatsCard'
import {
  Package, CheckCircle, AlertTriangle, Wrench,
  Archive, Store, ClipboardList, TrendingUp,
} from 'lucide-react'
import Link from 'next/link'
import { format } from 'date-fns'

export default function DashboardPage() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/dashboard')
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false) })
  }, [])

  if (loading) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card p-5 animate-pulse bg-gray-100 h-24" />
          ))}
        </div>
      </div>
    )
  }

  const { stats, byCat, byStore, recentAudits } = data

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">IT Asset overview across all stores</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard title="Total Assets"  value={stats.total}       icon={Package}       color="blue"   sub="all stores" />
        <StatsCard title="Working"        value={stats.working}     icon={CheckCircle}   color="green"  sub={`${stats.total ? Math.round(stats.working/stats.total*100) : 0}% of total`} />
        <StatsCard title="Damaged"        value={stats.damaged}     icon={AlertTriangle} color="red" />
        <StatsCard title="Under Repair"   value={stats.underRepair} icon={Wrench}        color="yellow" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <StatsCard title="Retired Assets" value={stats.retired}     icon={Archive}       color="gray" />
        <StatsCard title="Total Stores"   value={stats.storeCount}  icon={Store}         color="purple" />
      </div>

      <div className="card p-6">
        <h2 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-blue-600" />
          Assets by Category
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {Object.entries(byCat as Record<string,number>)
            .sort((a,b) => b[1]-a[1])
            .map(([cat, count]) => (
              <div key={cat} className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500 truncate">{cat}</p>
                <p className="text-xl font-bold text-gray-900 mt-0.5">{count}</p>
              </div>
            ))}
        </div>
      </div>

      <div className="card p-6">
        <h2 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Store className="h-4 w-4 text-blue-600" />
          Assets by Store
        </h2>
        {byStore.length === 0 ? (
          <p className="text-sm text-gray-500">No stores with assets yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2 pr-4 font-medium text-gray-600">Store</th>
                  <th className="text-right py-2 pr-4 font-medium text-gray-600">Total</th>
                  <th className="text-right py-2 font-medium text-gray-600">Issues</th>
                </tr>
              </thead>
              <tbody>
                {(byStore as any[]).map((s) => (
                  <tr key={s.name} className="border-b border-gray-100 last:border-0">
                    <td className="py-2.5 pr-4 font-medium text-gray-900">{s.name}</td>
                    <td className="py-2.5 pr-4 text-right text-gray-700">{s.total}</td>
                    <td className="py-2.5 text-right">
                      {s.damaged > 0
                        ? <span className="badge bg-red-100 text-red-700">{s.damaged}</span>
                        : <span className="text-green-600 text-xs">None</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-blue-600" />
            Recent Audits
          </h2>
          <Link href="/audits" className="text-sm text-blue-600 hover:underline">View all</Link>
        </div>
        {recentAudits.length > 0 ? (
          <div className="space-y-2">
            {(recentAudits as any[]).map((audit) => (
              <div key={audit.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <div>
                  <p className="text-sm font-medium text-gray-900">{audit.store?.name ?? 'Unknown Store'}</p>
                  <p className="text-xs text-gray-500">Week of {format(new Date(audit.week_start), 'MMM d, yyyy')}</p>
                </div>
                <span className={`badge ${
                  audit.status === 'completed' ? 'bg-green-100 text-green-800' :
                  audit.status === 'in_progress' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-gray-100 text-gray-600'
                }`}>{audit.status.replace('_',' ')}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500">No audits yet. <Link href="/audits" className="text-blue-600 hover:underline">Create one</Link></p>
        )}
      </div>
    </div>
  )
}
