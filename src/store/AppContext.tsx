import React, { createContext, useContext, useState, useCallback } from 'react'
import type { ExcelFile, SelectedField, CalculatedField, JoinConfig, ChartConfig, PageTab } from '@/types'

type AggType = 'none' | 'count' | 'sum' | 'avg' | 'max' | 'min'

interface AppState {
  files: ExcelFile[]
  selectedFields: SelectedField[]
  calculatedFields: CalculatedField[]
  joinConfigs: JoinConfig[]
  chartConfig: ChartConfig
  activeTab: PageTab
  composedData: Record<string, unknown>[]
  aggMap: Record<string, AggType>
}

interface AppContextType extends AppState {
  addFile: (file: ExcelFile) => void
  removeFile: (id: string) => void
  addSelectedField: (field: SelectedField, insertIndex?: number) => void
  removeSelectedField: (id: string) => void
  reorderSelectedFields: (fields: SelectedField[]) => void
  addCalculatedField: (field: CalculatedField) => void
  removeCalculatedField: (id: string) => void
  updateCalculatedField: (id: string, updates: Partial<CalculatedField>) => void
  setCalculatedFieldsOrder: (fields: CalculatedField[]) => void
  addJoinConfig: (config: JoinConfig) => void
  removeJoinConfig: (index: number) => void
  updateChartConfig: (config: Partial<ChartConfig>) => void
  setActiveTab: (tab: PageTab) => void
  setComposedData: (data: Record<string, unknown>[]) => void
  setAggMap: (map: Record<string, AggType>) => void
  updateAgg: (col: string, agg: AggType) => void
  clearAll: () => void
}

const defaultChartConfig: ChartConfig = {
  type: 'bar',
  title: '',
  xField: null,
  yFields: [],
  colorScheme: 'default',
}

const AppContext = createContext<AppContextType | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [files, setFiles] = useState<ExcelFile[]>([])
  const [selectedFields, setSelectedFields] = useState<SelectedField[]>([])
  const [calculatedFields, setCalculatedFields] = useState<CalculatedField[]>([])
  const [joinConfigs, setJoinConfigs] = useState<JoinConfig[]>([])
  const [chartConfig, setChartConfig] = useState<ChartConfig>(defaultChartConfig)
  const [activeTab, setActiveTab] = useState<PageTab>('data')
  const [composedData, setComposedData] = useState<Record<string, unknown>[]>([])
  const [aggMap, setAggMap] = useState<Record<string, AggType>>({})

  const addFile = useCallback((file: ExcelFile) => {
    setFiles(prev => [...prev, file])
  }, [])

  const removeFile = useCallback((id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id))
    setSelectedFields(prev => prev.filter(sf => sf.field.fileId !== id))
  }, [])

  const addSelectedField = useCallback((field: SelectedField, insertIndex?: number) => {
    setSelectedFields(prev => {
      if (prev.some(sf => sf.id === field.id)) return prev
      if (insertIndex !== undefined && insertIndex >= 0 && insertIndex <= prev.length) {
        const next = [...prev]
        next.splice(insertIndex, 0, field)
        return next
      }
      return [...prev, field]
    })
  }, [])

  const removeSelectedField = useCallback((id: string) => {
    setSelectedFields(prev => prev.filter(sf => sf.id !== id))
  }, [])

  const reorderSelectedFields = useCallback((fields: SelectedField[]) => {
    setSelectedFields(fields)
  }, [])

  const addCalculatedField = useCallback((field: CalculatedField) => {
    setCalculatedFields(prev => [...prev, field])
  }, [])

  const removeCalculatedField = useCallback((id: string) => {
    setCalculatedFields(prev => prev.filter(f => f.id !== id))
  }, [])

  const updateCalculatedField = useCallback((id: string, updates: Partial<CalculatedField>) => {
    setCalculatedFields(prev =>
      prev.map(f => f.id === id ? { ...f, ...updates } : f)
    )
  }, [])

  const setCalculatedFieldsOrder = useCallback((fields: CalculatedField[]) => {
    setCalculatedFields(fields)
  }, [])

  const addJoinConfig = useCallback((config: JoinConfig) => {
    setJoinConfigs(prev => [...prev, config])
  }, [])

  const removeJoinConfig = useCallback((index: number) => {
    setJoinConfigs(prev => prev.filter((_, i) => i !== index))
  }, [])

  const updateChartConfig = useCallback((config: Partial<ChartConfig>) => {
    setChartConfig(prev => ({ ...prev, ...config }))
  }, [])

  const updateAgg = useCallback((col: string, agg: AggType) => {
    setAggMap(prev => ({ ...prev, [col]: agg }))
  }, [])

  const clearAll = useCallback(() => {
    setFiles([])
    setSelectedFields([])
    setCalculatedFields([])
    setJoinConfigs([])
    setChartConfig(defaultChartConfig)
    setComposedData([])
    setAggMap({})
  }, [])

  return (
    <AppContext.Provider value={{
      files, selectedFields, calculatedFields, joinConfigs,
      chartConfig, activeTab, composedData, aggMap,
      addFile, removeFile,
      addSelectedField, removeSelectedField, reorderSelectedFields,
      addCalculatedField, removeCalculatedField, updateCalculatedField, setCalculatedFieldsOrder,
      addJoinConfig, removeJoinConfig,
      updateChartConfig, setActiveTab, setComposedData, setAggMap, updateAgg, clearAll,
    }}>
      {children}
    </AppContext.Provider>
  )
}

export function useAppContext() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useAppContext must be used within AppProvider')
  return ctx
}