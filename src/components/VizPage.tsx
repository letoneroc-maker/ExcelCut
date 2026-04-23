import React, { useRef, useCallback, useMemo, useState, useEffect } from 'react'
import ReactEChartsCore from 'echarts-for-react/lib/core'
import * as echarts from 'echarts/core'
import { BarChart, LineChart, PieChart, ScatterChart, RadarChart, FunnelChart } from 'echarts/charts'
import {
  GridComponent, TooltipComponent, TitleComponent,
  LegendComponent, ToolboxComponent, DataZoomComponent,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import {
  BarChart3, LineChart as LineChartIcon, PieChart as PieChartIcon,
  ScatterChart as ScatterChartIcon, Activity, Radar, ArrowDownNarrowWide,
  Flame, Download, Image as ImageIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAppContext } from '@/store/AppContext'
import { useToast } from '@/components/Toast'
import type { ChartConfig } from '@/types'

echarts.use([
  BarChart, LineChart, PieChart, ScatterChart, RadarChart, FunnelChart,
  GridComponent, TooltipComponent, TitleComponent,
  LegendComponent, ToolboxComponent, DataZoomComponent,
  CanvasRenderer,
])

const chartTypes: { type: ChartConfig['type']; label: string; icon: React.ReactNode }[] = [
  { type: 'bar', label: '柱状图', icon: <BarChart3 className="w-4 h-4" /> },
  { type: 'line', label: '折线图', icon: <LineChartIcon className="w-4 h-4" /> },
  { type: 'pie', label: '饼图', icon: <PieChartIcon className="w-4 h-4" /> },
  { type: 'scatter', label: '散点图', icon: <ScatterChartIcon className="w-4 h-4" /> },
  { type: 'area', label: '面积图', icon: <Activity className="w-4 h-4" /> },
  { type: 'radar', label: '雷达图', icon: <Radar className="w-4 h-4" /> },
  { type: 'funnel', label: '漏斗图', icon: <ArrowDownNarrowWide className="w-4 h-4" /> },
  { type: 'heatmap', label: '热力图', icon: <Flame className="w-4 h-4" /> },
]

const colorSchemes: Record<string, string[]> = {
  default: ['#6366f1', '#8b5cf6', '#a78bfa', '#818cf8', '#6d28d9', '#4f46e5', '#4338ca', '#7c3aed'],
  ocean: ['#0ea5e9', '#06b6d4', '#14b8a6', '#22d3ee', '#67e8f9', '#38bdf8', '#0284c7', '#0891b2'],
  sunset: ['#f43f5e', '#fb923c', '#fbbf24', '#f97316', '#ef4444', '#f59e0b', '#dc2626', '#ea580c'],
  forest: ['#22c55e', '#16a34a', '#4ade80', '#86efac', '#15803d', '#a3e635', '#65a30d', '#84cc16'],
  mono: ['#1e293b', '#334155', '#475569', '#64748b', '#94a3b8', '#cbd5e1', '#e2e8f0', '#f1f5f9'],
}

export function VizPage() {
  const { composedData, chartConfig, updateChartConfig, selectedFields, calculatedFields } = useAppContext()
  const { showToast } = useToast()
  const chartRef = useRef<ReactEChartsCore>(null)

  // Chart card resize state
  const [chartW, setChartW] = useState<number | '100%'>('100%')
  const [chartH, setChartH] = useState<number>(400)
  const [isResizing, setIsResizing] = useState(false)
  const resizeStart = useRef<{ mx: number; my: number; w: number; h: number } | null>(null)

  const allColumns = useMemo(() => [
    ...selectedFields.map(sf => sf.alias || sf.field.name),
    ...calculatedFields.map(cf => cf.name),
  ], [selectedFields, calculatedFields])

  const numericColumns = useMemo(() => {
    if (composedData.length === 0) return allColumns
    return allColumns.filter(col => {
      const sample = composedData.slice(0, 10)
      return sample.some(row => typeof row[col] === 'number' || !isNaN(Number(row[col])))
    })
  }, [composedData, allColumns])

  const getOption = useCallback((): echarts.EChartsCoreOption => {
    const { type, title, xField, yFields, colorScheme } = chartConfig
    const colors = colorSchemes[colorScheme] || colorSchemes.default

    if (!xField || yFields.length === 0 || composedData.length === 0) {
      return {
        title: { text: title || '请配置图表', left: 'center', top: 'center', textStyle: { color: '#94a3b8', fontSize: 14 } },
      }
    }

    const categories = composedData.map(row => String(row[xField] ?? ''))

    if (type === 'pie') {
      const yField = yFields[0]
      return {
        title: { text: title, left: 'center', textStyle: { fontSize: 14, fontWeight: 600 } },
        tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
        legend: { bottom: 10, type: 'scroll' },
        color: colors,
        series: [{
          type: 'pie',
          radius: ['40%', '70%'],
          avoidLabelOverlap: true,
          itemStyle: { borderRadius: 6, borderWidth: 2, borderColor: '#fff' },
          label: { show: true, fontSize: 11 },
          data: composedData.map(row => ({
            name: String(row[xField] ?? ''),
            value: Number(row[yField]) || 0,
          })),
        }],
      }
    }

    if (type === 'radar') {
      const max = Math.max(
        ...composedData.flatMap(row => yFields.map(f => Number(row[f]) || 0))
      ) * 1.2
      return {
        title: { text: title, left: 'center', textStyle: { fontSize: 14, fontWeight: 600 } },
        tooltip: {},
        legend: { bottom: 10, type: 'scroll' },
        color: colors,
        radar: {
          indicator: categories.slice(0, 20).map(name => ({ name, max: max || 100 })),
          shape: 'polygon',
        },
        series: yFields.map(f => ({
          type: 'radar' as const,
          data: [{ value: composedData.slice(0, 20).map(row => Number(row[f]) || 0), name: f }],
        })),
      }
    }

    if (type === 'funnel') {
      const yField = yFields[0]
      return {
        title: { text: title, left: 'center', textStyle: { fontSize: 14, fontWeight: 600 } },
        tooltip: { trigger: 'item', formatter: '{b}: {c}' },
        color: colors,
        series: [{
          type: 'funnel',
          left: '10%',
          width: '80%',
          sort: 'descending',
          label: { show: true, position: 'inside', fontSize: 11 },
          data: composedData.map(row => ({
            name: String(row[xField] ?? ''),
            value: Number(row[yField]) || 0,
          })),
        }],
      }
    }

    if (type === 'heatmap') {
      // Build heatmap from first two y fields as x/y indices
      const yField = yFields[0]
      const uniqueX = [...new Set(categories)]
      const data = composedData.map((row, i) => [
        uniqueX.indexOf(String(row[xField] ?? '')),
        i % Math.min(uniqueX.length, 20),
        Number(row[yField]) || 0,
      ])
      const maxVal = Math.max(...data.map(d => d[2]))
      return {
        title: { text: title, left: 'center', textStyle: { fontSize: 14, fontWeight: 600 } },
        tooltip: {},
        xAxis: { type: 'category', data: uniqueX.slice(0, 20) },
        yAxis: { type: 'category' },
        visualMap: { min: 0, max: maxVal || 100, calculable: true, orient: 'horizontal', left: 'center', bottom: 10 },
        series: [{ type: 'heatmap', data: data.slice(0, 400), label: { show: false } }],
      }
    }

    // Bar, line, area, scatter
    const seriesType = type === 'area' ? 'line' : type
    return {
      title: { text: title, left: 'center', textStyle: { fontSize: 14, fontWeight: 600 } },
      tooltip: { trigger: 'axis' },
      legend: { bottom: 10, type: 'scroll' },
      color: colors,
      grid: { top: 60, right: 20, bottom: 60, left: 50 },
      xAxis: {
        type: 'category',
        data: categories,
        axisLabel: { rotate: categories.length > 10 ? 45 : 0, fontSize: 10 },
      },
      yAxis: { type: 'value' },
      dataZoom: composedData.length > 50 ? [{ type: 'inside' }, { type: 'slider' }] : [],
      series: yFields.map(f => ({
        name: f,
        type: seriesType as 'bar' | 'line' | 'scatter',
        data: composedData.map(row => Number(row[f]) || 0),
        smooth: type === 'line' || type === 'area',
        areaStyle: type === 'area' ? { opacity: 0.15 } : undefined,
        itemStyle: { borderRadius: type === 'bar' ? [4, 4, 0, 0] : undefined },
      })),
    }
  }, [composedData, chartConfig])

  const handleExportPNG = () => {
    const instance = chartRef.current?.getEchartsInstance()
    if (!instance) { showToast('请先生成图表', 'error'); return }
    const url = instance.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: '#fff' })
    const a = document.createElement('a')
    a.href = url
    a.download = `ExPierceViz_chart_${Date.now()}.png`
    a.click()
    showToast('已导出 PNG 图片', 'success')
  }

  const handleExportSVG = () => {
    const instance = chartRef.current?.getEchartsInstance()
    if (!instance) { showToast('请先生成图表', 'error'); return }
    const url = instance.getDataURL({ type: 'svg' })
    const a = document.createElement('a')
    a.href = url
    a.download = `ExPierceViz_chart_${Date.now()}.svg`
    a.click()
    showToast('已导出 SVG 矢量图', 'success')
  }

  const toggleYField = (field: string) => {
    const current = chartConfig.yFields
    if (current.includes(field)) {
      updateChartConfig({ yFields: current.filter(f => f !== field) })
    } else {
      updateChartConfig({ yFields: [...current, field] })
    }
  }

  return (
    <div className="flex h-full">
      {/* Config sidebar */}
      <aside className="w-72 border-r bg-card flex flex-col shrink-0 overflow-y-auto">
        {/* Chart type */}
        <div className="p-3 border-b">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2.5">
            图表类型
          </h3>
          <div className="grid grid-cols-4 gap-1.5">
            {chartTypes.map(ct => (
              <button
                key={ct.type}
                onClick={() => updateChartConfig({ type: ct.type })}
                className={`flex flex-col items-center gap-1 p-2 rounded-lg text-[10px] transition-all ${
                  chartConfig.type === ct.type
                    ? 'bg-primary/10 text-primary ring-1 ring-primary/20'
                    : 'text-muted-foreground hover:bg-muted/50'
                }`}
              >
                {ct.icon}
                {ct.label}
              </button>
            ))}
          </div>
        </div>

        {/* Title */}
        <div className="p-3 border-b">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            图表标题
          </h3>
          <input
            type="text"
            placeholder="输入图表标题..."
            value={chartConfig.title}
            onChange={e => updateChartConfig({ title: e.target.value })}
            className="w-full px-2.5 py-1.5 text-xs rounded-md border bg-background outline-none focus:ring-1 focus:ring-primary/30 transition-shadow"
          />
        </div>

        {/* X Axis */}
        <div className="p-3 border-b">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            X 轴 / 分类
          </h3>
          <select
            value={chartConfig.xField || ''}
            onChange={e => updateChartConfig({ xField: e.target.value || null })}
            className="w-full px-2.5 py-1.5 text-xs rounded-md border bg-background outline-none"
          >
            <option value="">选择字段...</option>
            {allColumns.map(col => <option key={col} value={col}>{col}</option>)}
          </select>
        </div>

        {/* Y Axis */}
        <div className="p-3 border-b">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            Y 轴 / 数值
          </h3>
          <div className="space-y-1">
            {numericColumns.length === 0 ? (
              <p className="text-[11px] text-muted-foreground">无可用数值字段</p>
            ) : (
              numericColumns.map(col => (
                <label key={col} className="flex items-center gap-2 px-2 py-1 rounded-md hover:bg-muted/50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={chartConfig.yFields.includes(col)}
                    onChange={() => toggleYField(col)}
                    className="w-3.5 h-3.5 rounded text-primary accent-primary"
                  />
                  <span className="text-xs">{col}</span>
                </label>
              ))
            )}
          </div>
        </div>

        {/* Color scheme */}
        <div className="p-3 border-b">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            配色方案
          </h3>
          <div className="space-y-1.5">
            {Object.entries(colorSchemes).map(([key, colors]) => (
              <button
                key={key}
                onClick={() => updateChartConfig({ colorScheme: key })}
                className={`flex items-center gap-2 w-full px-2 py-1.5 rounded-md transition-all ${
                  chartConfig.colorScheme === key
                    ? 'bg-primary/5 ring-1 ring-primary/20'
                    : 'hover:bg-muted/50'
                }`}
              >
                <div className="flex gap-0.5">
                  {colors.slice(0, 5).map((c, i) => (
                    <div key={i} className="w-3 h-3 rounded-sm" style={{ backgroundColor: c }} />
                  ))}
                </div>
                <span className="text-xs capitalize">{key}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Export */}
        <div className="p-3">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2.5">
            导出
          </h3>
          <div className="space-y-2">
            <Button variant="outline" size="sm" className="w-full" onClick={handleExportPNG}>
              <ImageIcon className="w-3.5 h-3.5 mr-1.5" />
              导出 PNG
            </Button>
            <Button variant="outline" size="sm" className="w-full" onClick={handleExportSVG}>
              <Download className="w-3.5 h-3.5 mr-1.5" />
              导出 SVG
            </Button>
          </div>
        </div>
      </aside>

      {/* Chart area */}
      <div
        className="flex-1 flex flex-col p-6 bg-surface min-w-0 min-h-0 select-none"
        onMouseMove={e => {
          if (!isResizing || !resizeStart.current) return
          const dx = e.clientX - resizeStart.current.mx
          const dy = e.clientY - resizeStart.current.my
          setChartW(Math.max(300, resizeStart.current.w + dx))
          setChartH(Math.max(200, resizeStart.current.h + dy))
        }}
        onMouseUp={() => {
          if (isResizing) {
            setIsResizing(false)
            resizeStart.current = null
          }
        }}
      >
        {composedData.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                <BarChart3 className="w-8 h-8 text-muted-foreground/40" />
              </div>
              <h3 className="text-sm font-medium text-foreground mb-1">暂无数据</h3>
              <p className="text-xs text-muted-foreground">请先在数据页面上传并组合数据</p>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center">
            {/* Width presets */}
            <div className="flex items-center gap-1.5 mb-3 self-start">
              <span className="text-[11px] text-muted-foreground">宽度:</span>
              {(['100%', 900, 600, 400] as const).map(w => (
                <button
                  key={String(w)}
                  onClick={() => setChartW(w)}
                  className={`px-2 py-0.5 rounded text-[11px] transition-colors ${
                    chartW === w ? 'bg-primary/10 text-primary font-medium' : 'text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {w === '100%' ? '全宽' : `${w}px`}
                </button>
              ))}
              <span className="text-[11px] text-muted-foreground ml-2">高度:</span>
              {[300, 400, 500, 600].map(h => (
                <button
                  key={h}
                  onClick={() => setChartH(h)}
                  className={`px-2 py-0.5 rounded text-[11px] transition-colors ${
                    chartH === h ? 'bg-primary/10 text-primary font-medium' : 'text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {h}px
                </button>
              ))}
            </div>
            {/* Chart card */}
            <div
              className="relative rounded-xl bg-card border shadow-card overflow-hidden group"
              style={{
                width: typeof chartW === 'number' ? `${chartW}px` : chartW,
                height: `${chartH}px`,
              }}
            >
              <ReactEChartsCore
                ref={chartRef}
                echarts={echarts}
                option={getOption()}
                style={{ width: '100%', height: '100%' }}
                notMerge
                lazyUpdate
              />
              {/* Resize handle */}
              <div
                className="absolute bottom-0 right-0 w-6 h-6 cursor-se-resize opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center bg-muted/50 border-l border-t rounded-tl-lg"
                onMouseDown={e => {
                  e.preventDefault()
                  e.stopPropagation()
                  setIsResizing(true)
                  resizeStart.current = { mx: e.clientX, my: e.clientY, w: typeof chartW === 'number' ? chartW : 800, h: chartH }
                }}
              >
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                  <path d="M9 1L1 9M9 5L5 9M9 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-muted-foreground" />
                </svg>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
