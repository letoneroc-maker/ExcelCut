import React from 'react'
import { Database, BarChart3, Download, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAppContext } from '@/store/AppContext'
import type { PageTab } from '@/types'

type AggType = 'none' | 'count' | 'sum' | 'avg' | 'max' | 'min'

const aggLabels: Record<AggType, string> = {
  none: '', count: '计数', sum: '求和',
  avg: '均值', max: '最大', min: '最小',
}

function computeAgg(values: unknown[], agg: AggType, colType: 'number' | 'date' | 'text'): string {
  if (agg === 'none') return ''
  if (agg === 'count') return String(values.filter(v => v != null && v !== '').length)
  if (colType === 'number') {
    const nums = values.map(v => Number(v)).filter(n => !isNaN(n) && isFinite(n))
    if (!nums.length) return '-'
    const opts: Intl.NumberFormatOptions = { maximumFractionDigits: 2 }
    switch (agg) {
      case 'sum': return nums.reduce((a, b) => a + b, 0).toLocaleString('zh-CN', opts)
      case 'avg': return (nums.reduce((a, b) => a + b, 0) / nums.length).toLocaleString('zh-CN', opts)
      case 'max': return Math.max(...nums).toLocaleString('zh-CN', opts)
      case 'min': return Math.min(...nums).toLocaleString('zh-CN', opts)
    }
  }
  if (colType === 'date') {
    const dates = values
      .map(v => v instanceof Date ? v.getTime() : Date.parse(String(v)))
      .filter(t => !isNaN(t))
    if (!dates.length) return '-'
    switch (agg) {
      case 'max': return new Date(Math.max(...dates)).toLocaleDateString('zh-CN')
      case 'min': return new Date(Math.min(...dates)).toLocaleDateString('zh-CN')
    }
  }
  return '-'
}

function detectColType(values: unknown[]): 'number' | 'date' | 'text' {
  let numCount = 0, dateCount = 0, total = 0
  for (const v of values) {
    if (v == null || v === '') continue
    total++
    if (typeof v === 'number') numCount++
    else if (v instanceof Date) dateCount++
    else if (typeof v === 'string') {
      if (!isNaN(Number(v)) && v.trim() !== '') numCount++
      else if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(v)) dateCount++
    }
  }
  if (total === 0) return 'text'
  if (numCount / total > 0.6) return 'number'
  if (dateCount / total > 0.6) return 'date'
  return 'text'
}

export function TopNav() {
  const { activeTab, setActiveTab, files, composedData, selectedFields, calculatedFields, aggMap, clearAll } = useAppContext()

  const handleExportExcel = async () => {
    if (composedData.length === 0) return
    const XLSX = await import('xlsx')

    const allColumns = [
      ...selectedFields.map(sf => sf.alias || sf.field.name),
      ...calculatedFields.map(cf => cf.name),
    ]

    // Detect column types
    const colTypes: Record<string, 'number' | 'date' | 'text'> = {}
    for (const col of allColumns) {
      colTypes[col] = detectColType(composedData.slice(0, 50).map(r => r[col]))
    }

    // Build export data
    const exportData: Record<string, unknown>[] = [...composedData]

    // Append stats row if any agg is set
    const hasAgg = Object.values(aggMap).some(a => a && a !== 'none')
    if (hasAgg) {
      const statsRow: Record<string, unknown> = {}
      for (const col of allColumns) {
        const agg = aggMap[col] || 'none'
        if (agg !== 'none') {
          const values = composedData.map(r => r[col])
          const label = aggLabels[agg]
          const val = computeAgg(values, agg, colTypes[col] || 'text')
          statsRow[col] = val ? `${label}: ${val}` : ''
        } else {
          statsRow[col] = ''
        }
      }
      exportData.push(statsRow)
    }

    const ws = XLSX.utils.json_to_sheet(exportData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'ExPierceViz')
    XLSX.writeFile(wb, 'ExPierceViz_export.xlsx')
  }

  const tabs: { id: PageTab; label: string; icon: React.ReactNode }[] = [
    { id: 'data', label: '数据', icon: <Database className="w-4 h-4" /> },
    { id: 'viz', label: '可视化', icon: <BarChart3 className="w-4 h-4" /> },
  ]

  return (
    <header className="h-14 border-b bg-card flex items-center px-4 gap-4 shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-2.5 mr-4">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center btn-primary-gradient">
          <span className="text-primary-foreground font-bold text-sm">EP</span>
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-bold gradient-text leading-tight">ExPierceViz</span>
          <span className="text-[10px] text-muted-foreground leading-tight">一表穿透，数显万象</span>
        </div>
      </div>

      {/* Tabs */}
      <nav className="flex items-center gap-1 border rounded-lg p-0.5 bg-muted/50">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
              activeTab === tab.id
                ? 'bg-card text-primary shadow-elegant'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </nav>

      <div className="flex-1" />

      {/* Actions */}
      <div className="flex items-center gap-2">
        {files.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clearAll} className="text-muted-foreground">
            <Trash2 className="w-3.5 h-3.5 mr-1.5" />
            清空
          </Button>
        )}
        {activeTab === 'data' && composedData.length > 0 && (
          <Button variant="gradient" size="sm" onClick={handleExportExcel}>
            <Download className="w-3.5 h-3.5 mr-1.5" />
            导出 Excel
          </Button>
        )}
      </div>
    </header>
  )
}
