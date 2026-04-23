export interface ExcelField {
  name: string
  type: 'text' | 'number' | 'date' | 'bool'
  fileId: string
  fileName: string
  index: number
}

export interface ExcelFile {
  id: string
  name: string
  fields: ExcelField[]
  data: Record<string, unknown>[]
  sheetName: string
}

export interface SelectedField {
  id: string
  field: ExcelField
  alias?: string
}

export interface CalculatedField {
  id: string
  name: string
  expression: string
  type: 'number'
}

export interface JoinConfig {
  leftFileId: string
  rightFileId: string
  leftField: string
  rightField: string
  type: 'left' | 'inner'
}

export interface ChartConfig {
  type: 'bar' | 'line' | 'pie' | 'scatter' | 'area' | 'radar' | 'heatmap' | 'funnel'
  title: string
  xField: string | null
  yFields: string[]
  colorScheme: string
}

export type PageTab = 'data' | 'viz'
