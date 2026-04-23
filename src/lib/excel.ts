import * as XLSX from 'xlsx'
import type { ExcelFile, ExcelField } from '@/types'

function detectFieldType(values: unknown[]): ExcelField['type'] {
  let numCount = 0
  let dateCount = 0
  let boolCount = 0
  let total = 0

  for (const v of values) {
    if (v == null || v === '') continue
    total++
    if (typeof v === 'number') numCount++
    else if (typeof v === 'boolean') boolCount++
    else if (v instanceof Date) dateCount++
    else if (typeof v === 'string') {
      if (!isNaN(Number(v)) && v.trim() !== '') numCount++
      else if (!isNaN(Date.parse(v)) && /\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(v)) dateCount++
      else if (['true', 'false', 'yes', 'no', '是', '否'].includes(v.toLowerCase())) boolCount++
    }
  }

  if (total === 0) return 'text'
  if (boolCount / total > 0.8) return 'bool'
  if (dateCount / total > 0.8) return 'date'
  if (numCount / total > 0.8) return 'number'
  return 'text'
}

/**
 * 检测是否为行列转置格式：
 * 如果第一列（字段名列）的值几乎全部是文本（字段名风格），
 * 而其他列的第一行是数值或文本，则认为是转置格式，需要自动转置。
 */
function detectTransposed(jsonData: Record<string, unknown>[]): boolean {
  if (jsonData.length < 2) return false

  const headers = Object.keys(jsonData[0])
  if (headers.length < 2) return false

  const firstCol = headers[0]
  // 第一列的值（除第一个外的其余行）
  const firstColValues = jsonData.slice(1).map(r => r[firstCol])
  // 其他列的第一行值
  const otherHeaders = headers.slice(1)
  const otherFirstRow = jsonData[0]

  // 启发式：其他列的第一行几乎全是数值，而第一列的其余行几乎全是文本
  let otherNumericCount = 0
  let otherTotal = 0
  for (const h of otherHeaders) {
    const v = otherFirstRow[h]
    otherTotal++
    if (typeof v === 'number' || (typeof v === 'string' && !isNaN(Number(v)) && v.trim() !== '')) {
      otherNumericCount++
    }
  }

  // 辅助：检查第一列的其他行是否像字段名
  // 如果第一列包含类似 "销售额", "成本" 这样的文本（而非日期或ID）
  let firstColLooksLikeFieldNames = 0
  for (const v of firstColValues) {
    const s = String(v ?? '')
    if (
      s.length > 0 &&
      !/^\d{4}[-/]\d{1,2}/.test(s) && // 不是日期
      !/^\d+$/.test(s) && // 不是纯数字ID
      !['true', 'false', '是', '否'].includes(s.toLowerCase()) // 不是布尔
    ) {
      firstColLooksLikeFieldNames++
    }
  }

  // 转置判断：其他列首行是数值，且第一列看起来像字段名
  const otherIsNumeric = otherTotal > 0 && otherNumericCount / otherTotal > 0.6
  const firstColIsFieldNames = firstColValues.length > 0 &&
    firstColLooksLikeFieldNames / firstColValues.length > 0.6

  return otherIsNumeric && firstColIsFieldNames
}

/**
 * 将行列转置数据转为标准格式
 * 转置前: { 字段名: [A,B,C], 列1: [1,2,3], 列2: [4,5,6] }
 * 转置后: [{字段名: A, 列1: 1, 列2: 4}, {字段名: B, 列1: 2, 列2: 5}, ...]
 */
function transposeData(jsonData: Record<string, unknown>[]): Record<string, unknown>[] {
  if (jsonData.length === 0) return []

  const headers = Object.keys(jsonData[0])
  const fieldNames = jsonData.map(r => String(r[headers[0]] ?? ''))

  const result: Record<string, unknown>[] = []
  for (let i = 0; i < fieldNames.length; i++) {
    const row: Record<string, unknown> = {}
    for (const h of headers) {
      if (h === headers[0]) {
        // 第一列作为字段名列，用其他行的值填充
        row['字段名'] = fieldNames[i]
      } else {
        row[h] = jsonData[i]?.[h] ?? ''
      }
    }
    result.push(row)
  }
  return result
}

export function parseExcelFile(file: File): Promise<ExcelFile> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer)
        const workbook = XLSX.read(data, { type: 'array', cellDates: true })
        const sheetName = workbook.SheetNames[0]
        const sheet = workbook.Sheets[sheetName]
        let jsonData = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' })

        // 检测并处理行列转置
        if (detectTransposed(jsonData)) {
          jsonData = transposeData(jsonData)
        }

        const fileId = `file_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
        const headers = Object.keys(jsonData[0] || {})

        const fields: ExcelField[] = headers.map((name, index) => {
          const values = jsonData.map(row => row[name])
          return {
            name,
            type: detectFieldType(values),
            fileId,
            fileName: file.name,
            index,
          }
        })

        resolve({
          id: fileId,
          name: file.name,
          fields,
          data: jsonData,
          sheetName,
        })
      } catch (err) {
        reject(new Error(`解析文件失败: ${(err as Error).message}`))
      }
    }
    reader.onerror = () => reject(new Error('读取文件失败'))
    reader.readAsArrayBuffer(file)
  })
}

export function composeData(
  files: ExcelFile[],
  selectedFields: { field: ExcelField; alias?: string }[],
  calculatedFields: { name: string; expression: string }[],
  joinConfigs: { leftFileId: string; rightFileId: string; leftField: string; rightField: string; type: 'left' | 'inner' }[]
): Record<string, unknown>[] {
  if (selectedFields.length === 0 && calculatedFields.length === 0) return []

  const fileIds = [...new Set(selectedFields.map(sf => sf.field.fileId))]

  let baseData: Record<string, unknown>[]

  if (fileIds.length === 0) {
    baseData = []
  } else if (fileIds.length === 1) {
    const file = files.find(f => f.id === fileIds[0])
    baseData = file ? [...file.data] : []
  } else {
    const primaryFileId = fileIds[0]
    const primaryFile = files.find(f => f.id === primaryFileId)
    if (!primaryFile) return []

    baseData = [...primaryFile.data]

    for (let i = 1; i < fileIds.length; i++) {
      const secondaryFileId = fileIds[i]
      const secondaryFile = files.find(f => f.id === secondaryFileId)
      if (!secondaryFile) continue

      const joinConfig = joinConfigs.find(
        jc => (jc.leftFileId === primaryFileId && jc.rightFileId === secondaryFileId) ||
              (jc.leftFileId === secondaryFileId && jc.rightFileId === primaryFileId)
      )

      if (joinConfig) {
        const isReversed = joinConfig.leftFileId === secondaryFileId
        const leftKey = isReversed ? joinConfig.rightField : joinConfig.leftField
        const rightKey = isReversed ? joinConfig.leftField : joinConfig.rightField
        const rightData = secondaryFile.data

        const rightIndex = new Map<string, Record<string, unknown>>()
        for (const row of rightData) {
          const key = String(row[rightKey] ?? '')
          if (!rightIndex.has(key)) rightIndex.set(key, row)
        }

        const joinType = joinConfig.type
        const newData: Record<string, unknown>[] = []
        for (const leftRow of baseData) {
          const key = String(leftRow[leftKey] ?? '')
          const rightRow = rightIndex.get(key)
          if (rightRow) {
            const merged: Record<string, unknown> = { ...leftRow }
            for (const [k, v] of Object.entries(rightRow)) {
              merged[`${secondaryFile.name}::${k}`] = v
            }
            newData.push(merged)
          } else if (joinType === 'left') {
            newData.push({ ...leftRow })
          }
        }
        baseData = newData
      } else {
        const maxLen = Math.max(baseData.length, secondaryFile.data.length)
        for (let r = 0; r < maxLen; r++) {
          if (r >= baseData.length) baseData.push({})
          const secondaryRow = secondaryFile.data[r] || {}
          for (const [k, v] of Object.entries(secondaryRow)) {
            baseData[r][`${secondaryFile.name}::${k}`] = v
          }
        }
      }
    }
  }

  // 构建数据
  const result = baseData.map(row => {
    const newRow: Record<string, unknown> = {}
    for (const sf of selectedFields) {
      const fieldKey = sf.field.fileId === fileIds[0]
        ? sf.field.name
        : `${sf.field.fileName}::${sf.field.name}`
      const alias = sf.alias || sf.field.name
      newRow[alias] = row[fieldKey] ?? row[sf.field.name] ?? ''
    }

    for (const cf of calculatedFields) {
      try {
        const expr = cf.expression.replace(/\[([^\]]+)\]/g, (_, fieldName) => {
          const val = newRow[fieldName]
          return typeof val === 'number' ? String(val) : `0`
        })
        const calcResult = Function(`"use strict"; return (${expr})`)()
        newRow[cf.name] = typeof calcResult === 'number' && isFinite(calcResult) ? Math.round(calcResult * 1000) / 1000 : 0
      } catch {
        newRow[cf.name] = 0
      }
    }

    return newRow
  })

  return result
}
