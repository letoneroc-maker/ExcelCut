import React, { useCallback, useRef } from 'react'
import { Upload, FileSpreadsheet, ChevronDown, ChevronRight, X, Type, Hash, Calendar, ToggleLeft, GripVertical } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAppContext } from '@/store/AppContext'
import { parseExcelFile } from '@/lib/excel'
import { useToast } from '@/components/Toast'
import type { ExcelField } from '@/types'

const typeIcons: Record<ExcelField['type'], React.ReactNode> = {
  text: <Type className="w-3 h-3" />,
  number: <Hash className="w-3 h-3" />,
  date: <Calendar className="w-3 h-3" />,
  bool: <ToggleLeft className="w-3 h-3" />,
}

const typeColors: Record<ExcelField['type'], string> = {
  text: 'bg-field-text/10 text-field-text border-field-text/20',
  number: 'bg-field-number/10 text-field-number border-field-number/20',
  date: 'bg-field-date/10 text-field-date border-field-date/20',
  bool: 'bg-field-bool/10 text-field-bool border-field-bool/20',
}

export function FilePanel() {
  const { files, addFile, removeFile, addSelectedField, selectedFields } = useAppContext()
  const { showToast } = useToast()
  const inputRef = useRef<HTMLInputElement>(null)
  const [expandedFiles, setExpandedFiles] = React.useState<Set<string>>(new Set())

  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files
    if (!fileList) return

    for (const file of Array.from(fileList)) {
      if (!file.name.match(/\.(xlsx|xls|csv)$/i)) {
        showToast(`不支持的文件格式: ${file.name}`, 'error')
        continue
      }
      try {
        const parsed = await parseExcelFile(file)
        addFile(parsed)
        setExpandedFiles(prev => new Set([...prev, parsed.id]))
        showToast(`已加载 ${file.name}（${parsed.data.length} 行）`, 'success')
      } catch (err) {
        showToast((err as Error).message, 'error')
      }
    }
    if (inputRef.current) inputRef.current.value = ''
  }, [addFile, showToast])

  const toggleExpand = (fileId: string) => {
    setExpandedFiles(prev => {
      const next = new Set(prev)
      if (next.has(fileId)) next.delete(fileId)
      else next.add(fileId)
      return next
    })
  }

  const handleFieldClick = (field: ExcelField) => {
    const id = `${field.fileId}::${field.name}`
    if (selectedFields.some(sf => sf.id === id)) return
    addSelectedField({ id, field })
    showToast(`已添加字段: ${field.name}`, 'info')
  }

  const handleDragStart = (e: React.DragEvent, field: ExcelField) => {
    e.dataTransfer.setData('application/json', JSON.stringify({
      id: `${field.fileId}::${field.name}`,
      field,
    }))
    e.dataTransfer.effectAllowed = 'copy'
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
  }, [])

  return (
    <aside className="w-64 border-r bg-card flex flex-col shrink-0 h-full">
      {/* Header */}
      <div className="p-3 border-b">
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2.5">
          数据源
        </h2>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          multiple
          onChange={handleFileUpload}
          className="hidden"
        />
        <Button
          variant="outline"
          size="sm"
          className="w-full justify-center gap-2"
          onClick={() => inputRef.current?.click()}
        >
          <Upload className="w-3.5 h-3.5" />
          上传 Excel 文件
        </Button>
      </div>

      {/* File list */}
      <div className="flex-1 overflow-y-auto p-2" onDrop={handleDrop} onDragOver={e => e.preventDefault()}>
        {files.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mb-3">
              <FileSpreadsheet className="w-6 h-6 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">
              上传 Excel 文件开始
            </p>
            <p className="text-xs text-muted-foreground/60 mt-1">
              支持 .xlsx / .xls / .csv
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {files.map(file => {
              const isExpanded = expandedFiles.has(file.id)
              return (
                <div key={file.id} className="animate-fade-in">
                  {/* File header */}
                  <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg hover:bg-muted/50 group cursor-pointer"
                       onClick={() => toggleExpand(file.id)}>
                    {isExpanded
                      ? <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      : <ChevronRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    }
                    <FileSpreadsheet className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="text-xs font-medium truncate flex-1">{file.name}</span>
                    <span className="text-[10px] text-muted-foreground">{file.data.length}行</span>
                    <button
                      onClick={e => { e.stopPropagation(); removeFile(file.id) }}
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3 h-3 text-muted-foreground hover:text-destructive" />
                    </button>
                  </div>
                  {/* Fields */}
                  {isExpanded && (
                    <div className="ml-4 pl-2 border-l border-border/50 space-y-0.5 py-1">
                      {file.fields.map(field => {
                        const isSelected = selectedFields.some(
                          sf => sf.id === `${field.fileId}::${field.name}`
                        )
                        return (
                          <div
                            key={field.name}
                            draggable
                            onDragStart={e => handleDragStart(e, field)}
                            onClick={() => handleFieldClick(field)}
                            className={`field-chip border ${typeColors[field.type]} ${
                              isSelected ? 'ring-1 ring-primary/30 opacity-60' : ''
                            }`}
                          >
                            <GripVertical className="w-2.5 h-2.5 opacity-40" />
                            {typeIcons[field.type]}
                            <span className="truncate max-w-[140px]">{field.name}</span>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </aside>
  )
}
