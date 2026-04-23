import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { X, Columns3, ArrowDownUp, GripVertical } from 'lucide-react'
import { useAppContext } from '@/store/AppContext'
import { composeData } from '@/lib/excel'
import type { ExcelField } from '@/types'

type AggType = 'none' | 'count' | 'sum' | 'avg' | 'max' | 'min'

const aggLabels: Record<AggType, string> = {
  none: '—', count: '计数', sum: '求和',
  avg: '均值', max: '最大', min: '最小',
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

function getAggs(colType: 'number' | 'date' | 'text'): AggType[] {
  if (colType === 'number') return ['none', 'count', 'sum', 'avg', 'max', 'min']
  if (colType === 'date') return ['none', 'count', 'max', 'min']
  return ['none', 'count']
}

export function DataWorkspace() {
  const {
    files, selectedFields, calculatedFields, joinConfigs, aggMap, updateAgg,
    addSelectedField, removeSelectedField, removeCalculatedField, reorderSelectedFields, setCalculatedFieldsOrder,
    composedData, setComposedData,
  } = useAppContext()

  useEffect(() => {
    const data = composeData(files, selectedFields, calculatedFields, joinConfigs)
    setComposedData(data)
  }, [files, selectedFields, calculatedFields, joinConfigs, setComposedData])

  // ======== All chips: selected fields + calculated fields, ALL sortable =========
  const allChips = useMemo(() => [
    ...selectedFields.map(sf => ({ kind: 'field' as const, id: sf.id, label: sf.alias || sf.field.name, fileName: sf.field.fileName })),
    ...calculatedFields.map(cf => ({ kind: 'calc' as const, id: cf.id, label: cf.name })),
  ], [selectedFields, calculatedFields])

  // ======== External drag: new field dropped at a gap =========
  const [dropGapIndex, setDropGapIndex] = useState<number | null>(null)

  const handleExternalDragOver = useCallback((e: React.DragEvent, gapIdx: number) => {
    e.preventDefault()
    e.stopPropagation()
    setDropGapIndex(gapIdx)
    e.dataTransfer.dropEffect = 'copy'
  }, [])

  const handleExternalDrop = useCallback((e: React.DragEvent, gapIdx: number) => {
    e.preventDefault()
    e.stopPropagation()
    setDropGapIndex(null)
    try {
      const raw = e.dataTransfer.getData('application/json')
      if (!raw) return
      const { id, field } = JSON.parse(raw) as { id: string; field: ExcelField }
      addSelectedField({ id, field }, gapIdx)
    } catch { /* ignore */ }
  }, [addSelectedField])

  // ======== Internal reorder drag =========
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [overIdx, setOverIdx] = useState<number | null>(null)
  const dragIdxRef = useRef<number | null>(null)

  const handleChipDragStart = useCallback((idx: number) => {
    dragIdxRef.current = idx
    setDragIdx(idx)
  }, [])

  const handleChipDragOver = useCallback((e: React.DragEvent, idx: number) => {
    e.preventDefault()
    e.stopPropagation()
    if (dragIdxRef.current !== null && dragIdxRef.current !== idx) {
      setOverIdx(idx)
    }
  }, [])

  const handleChipDrop = useCallback((e: React.DragEvent, targetIdx: number) => {
    e.preventDefault()
    e.stopPropagation()
    const currentDragIdx = dragIdxRef.current
    dragIdxRef.current = null
    setDragIdx(null)
    setOverIdx(null)
    if (currentDragIdx === null || currentDragIdx === targetIdx) return

    const sfCount = selectedFields.length
    const fromIsCalc = currentDragIdx >= sfCount
    const toIsCalc = targetIdx >= sfCount

    if (!fromIsCalc && !toIsCalc) {
      const newFields = [...selectedFields]
      const [moved] = newFields.splice(currentDragIdx, 1)
      newFields.splice(targetIdx, 0, moved)
      reorderSelectedFields(newFields)
    } else if (fromIsCalc && toIsCalc) {
      const cfFromIdx = currentDragIdx - sfCount
      const cfToIdx = targetIdx - sfCount
      const newCalcs = [...calculatedFields]
      const [moved] = newCalcs.splice(cfFromIdx, 1)
      newCalcs.splice(cfToIdx, 0, moved)
      setCalculatedFieldsOrder(newCalcs)
    }
  }, [selectedFields, calculatedFields, reorderSelectedFields, setCalculatedFieldsOrder])

  const handleChipDragEnd = useCallback(() => {
    dragIdxRef.current = null
    setDragIdx(null)
    setOverIdx(null)
    setDropGapIndex(null)
  }, [])

  // ======== Derived data ========
  const allColumns = useMemo(() => [
    ...selectedFields.map(sf => sf.alias || sf.field.name),
    ...calculatedFields.map(cf => cf.name),
  ], [selectedFields, calculatedFields])

  const colTypes = useMemo(() => {
    const map: Record<string, 'number' | 'date' | 'text'> = {}
    for (const col of allColumns) {
      map[col] = detectColType(composedData.slice(0, 50).map(r => r[col]))
    }
    return map
  }, [allColumns, composedData])

  const aggResults = useMemo(() => {
    const results: Record<string, string> = {}
    for (const col of allColumns) {
      results[col] = computeAgg(composedData.map(r => r[col]), aggMap[col] || 'none', colTypes[col] || 'text')
    }
    return results
  }, [allColumns, aggMap, composedData, colTypes])

  const hasAgg = Object.values(aggMap).some(a => a && a !== 'none')

  // ======== Render: gap + chip alternating =========
  const totalGaps = allChips.length + 1

  const renderChips = () => {
    const elements: React.ReactNode[] = []

    for (let i = 0; i < totalGaps; i++) {
      elements.push(
        <div
          key={`gap-${i}`}
          className={`h-6 w-1 shrink-0 rounded-full transition-all duration-200 ${
            dropGapIndex === i ? 'bg-primary/70 w-2' : 'bg-border/40 hover:bg-border/70'
          }`}
          onDragOver={e => handleExternalDragOver(e, i)}
          onDrop={e => handleExternalDrop(e, i)}
        />
      )

      if (i < allChips.length) {
        const chip = allChips[i]
        const isDragging = dragIdx === i
        const isOver = overIdx === i && dragIdx !== null

        if (chip.kind === 'field') {
          const sf = selectedFields.find(f => f.id === chip.id)
          if (!sf) continue
          elements.push(
            <div
              key={chip.id}
              draggable
              onDragStart={() => handleChipDragStart(i)}
              onDragOver={e => handleChipDragOver(e, i)}
              onDrop={e => handleChipDrop(e, i)}
              onDragEnd={handleChipDragEnd}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium cursor-grab active:cursor-grabbing transition-all shrink-0 ${
                isDragging ? 'opacity-40 scale-95' : 'bg-primary/5 border border-primary/15 text-primary hover:shadow-md hover:-translate-y-px'
              } ${isOver ? 'ring-2 ring-primary/40 ring-offset-1' : ''}`}
            >
              <GripVertical className="w-2.5 h-2.5 opacity-40 shrink-0" />
              <span className="max-w-[100px] truncate">{chip.label}</span>
              <span className="text-[10px] text-muted-foreground shrink-0 truncate max-w-[60px]">
                {chip.fileName.replace(/\.[^.]+$/, '')}
              </span>
              <button onClick={() => removeSelectedField(chip.id)} className="hover:text-destructive shrink-0">
                <X className="w-3 h-3" />
              </button>
            </div>
          )
        } else {
          const cf = calculatedFields.find(f => f.id === chip.id)
          if (!cf) continue
          elements.push(
            <div
              key={chip.id}
              draggable
              onDragStart={() => handleChipDragStart(i)}
              onDragOver={e => handleChipDragOver(e, i)}
              onDrop={e => handleChipDrop(e, i)}
              onDragEnd={handleChipDragEnd}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium cursor-grab active:cursor-grabbing transition-all shrink-0 ${
                isDragging ? 'opacity-40 scale-95' : 'bg-warning/10 border border-warning/20 text-warning hover:shadow-md hover:-translate-y-px'
              } ${isOver ? 'ring-2 ring-warning/40 ring-offset-1' : ''}`}
            >
              <GripVertical className="w-2.5 h-2.5 opacity-40 shrink-0" />
              <span className="text-[10px] font-bold">fx</span>
              <span className="max-w-[100px] truncate">{cf.name}</span>
              <button onClick={(e) => { e.stopPropagation(); removeCalculatedField(chip.id) }} className="hover:text-destructive shrink-0">
                <X className="w-3 h-3" />
              </button>
            </div>
          )
        }
      }
    }

    return elements
  }

  // ======== Stats row =========
  const statsRow = (
    <tr className="bg-muted/60 border-t-2 border-primary/15">
      <td className="px-3 py-2 text-muted-foreground/60 w-10 font-semibold text-[11px]">∑</td>
      {allColumns.map(col => {
        const agg = aggMap[col] || 'none'
        const colType = colTypes[col] || 'text'
        const val = aggResults[col]
        return (
          <td key={col} className="px-3 py-2 whitespace-nowrap max-w-[200px]">
            <select
              value={agg}
              onChange={e => updateAgg(col, e.target.value as AggType)}
              className="w-full text-[11px] px-1.5 py-1 rounded border bg-card cursor-pointer outline-none focus:ring-1 focus:ring-primary/30 mb-0.5"
              style={{ paddingRight: '20px' }}
            >
              {getAggs(colType).map(a => (
                <option key={a} value={a}>{aggLabels[a]}</option>
              ))}
            </select>
            {agg !== 'none' && val && (
              <div className="text-[10px] text-foreground font-medium truncate">{val}</div>
            )}
          </td>
        )
      })}
    </tr>
  )

  return (
    <div className="flex-1 flex flex-col h-full min-w-0">
      <div
        className="border-b px-4 py-3 flex items-center gap-1.5 min-h-[52px] flex-wrap transition-all duration-150"
        onDragLeave={() => setDropGapIndex(null)}
      >
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mr-2 shrink-0">
          <Columns3 className="w-3.5 h-3.5" />
          <span>列:</span>
        </div>
        {allChips.length === 0 ? (
          <p
            className="text-xs text-muted-foreground/60"
            onDragOver={e => handleExternalDragOver(e, 0)}
            onDrop={e => handleExternalDrop(e, 0)}
          >
            从左侧拖拽字段到此处，或点击字段添加
          </p>
        ) : (
          renderChips()
        )}
      </div>

      <div className="flex-1 overflow-auto min-h-0">
        {composedData.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
              <ArrowDownUp className="w-8 h-8 text-muted-foreground/40" />
            </div>
            <h3 className="text-sm font-medium text-foreground mb-1">开始组合数据</h3>
            <p className="text-xs text-muted-foreground max-w-[280px]">
              上传 Excel 文件后，将字段拖拽到上方列区域即可预览组合后的数据
            </p>
          </div>
        ) : (
          <table className="w-full text-xs">
            <thead className="sticky top-0 z-10">
              <tr className="bg-muted/80 backdrop-blur-sm">
                <th className="px-3 py-2 text-left font-semibold text-muted-foreground w-10 select-none">#</th>
                {allColumns.map(col => (
                  <th key={col} className="px-3 py-2 text-left font-semibold text-muted-foreground whitespace-nowrap select-none">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {composedData.slice(0, 200).map((row, i) => (
                <tr key={i} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                  <td className="px-3 py-1.5 text-muted-foreground/60">{i + 1}</td>
                  {allColumns.map(col => (
                    <td key={col} className="px-3 py-1.5 whitespace-nowrap max-w-[200px] truncate">
                      {String(row[col] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>

            <tbody>{statsRow}</tbody>
          </table>
        )}
        {composedData.length > 200 && (
          <div className="px-4 py-2 text-xs text-muted-foreground text-center border-t">
            显示前 200 行 / 共 {composedData.length} 行
          </div>
        )}
      </div>

      {composedData.length > 0 && (
        <div className="border-t px-4 py-2 flex items-center gap-4 text-xs text-muted-foreground bg-card shrink-0">
          <span>{composedData.length} 行</span>
          <span>{allColumns.length} 列</span>
          {hasAgg && <span className="text-primary">已启用统计</span>}
        </div>
      )}
    </div>
  )
}