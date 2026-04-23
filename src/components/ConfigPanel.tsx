import React, { useState } from 'react'
import { Plus, X, Calculator, Link2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAppContext } from '@/store/AppContext'
import { useToast } from '@/components/Toast'

export function ConfigPanel() {
  const {
    files, selectedFields, calculatedFields,
    addCalculatedField, removeCalculatedField, updateCalculatedField,
    joinConfigs, addJoinConfig, removeJoinConfig,
  } = useAppContext()
  const { showToast } = useToast()

  const [newFieldName, setNewFieldName] = useState('')
  const [newFieldExpr, setNewFieldExpr] = useState('')

  const handleAddCalcField = () => {
    if (!newFieldName.trim() || !newFieldExpr.trim()) {
      showToast('请填写字段名和表达式', 'error')
      return
    }
    addCalculatedField({
      id: `calc_${Date.now()}`,
      name: newFieldName.trim(),
      expression: newFieldExpr.trim(),
      type: 'number',
    })
    showToast(`已创建计算字段: ${newFieldName}`, 'success')
    setNewFieldName('')
    setNewFieldExpr('')
  }

  // Join config
  const [joinLeftFile, setJoinLeftFile] = useState('')
  const [joinRightFile, setJoinRightFile] = useState('')
  const [joinLeftField, setJoinLeftField] = useState('')
  const [joinRightField, setJoinRightField] = useState('')

  const handleAddJoin = () => {
    if (!joinLeftFile || !joinRightFile || !joinLeftField || !joinRightField) {
      showToast('请完整填写关联配置', 'error')
      return
    }
    addJoinConfig({
      leftFileId: joinLeftFile,
      rightFileId: joinRightFile,
      leftField: joinLeftField,
      rightField: joinRightField,
      type: 'left',
    })
    showToast('已添加表关联', 'success')
    setJoinLeftFile('')
    setJoinRightFile('')
    setJoinLeftField('')
    setJoinRightField('')
  }

  const leftFileFields = files.find(f => f.id === joinLeftFile)?.fields || []
  const rightFileFields = files.find(f => f.id === joinRightFile)?.fields || []

  // Available field names for expression hints
  const availableFieldNames = selectedFields.map(sf => sf.alias || sf.field.name)

  return (
    <aside className="w-72 border-l bg-card flex flex-col shrink-0 h-full overflow-y-auto">
      {/* Calculated fields */}
      <div className="p-3 border-b">
        <div className="flex items-center gap-1.5 mb-3">
          <Calculator className="w-3.5 h-3.5 text-primary" />
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            计算字段
          </h3>
        </div>

        {/* Existing calculated fields */}
        {calculatedFields.length > 0 && (
          <div className="space-y-2 mb-3">
            {calculatedFields.map(cf => (
              <div key={cf.id} className="flex items-start gap-2 p-2 rounded-lg bg-muted/50 group">
                <div className="flex-1 min-w-0">
                  <input
                    type="text"
                    value={cf.name}
                    onChange={e => updateCalculatedField(cf.id, { name: e.target.value })}
                    className="text-xs font-medium bg-transparent border-none outline-none w-full"
                  />
                  <input
                    type="text"
                    value={cf.expression}
                    onChange={e => updateCalculatedField(cf.id, { expression: e.target.value })}
                    className="text-[11px] text-muted-foreground bg-transparent border-none outline-none w-full mt-0.5 font-mono"
                  />
                </div>
                <button onClick={() => removeCalculatedField(cf.id)} className="opacity-0 group-hover:opacity-100 transition-opacity mt-0.5">
                  <X className="w-3 h-3 text-muted-foreground hover:text-destructive" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* New calculated field form */}
        <div className="space-y-2">
          <input
            type="text"
            placeholder="字段名称"
            value={newFieldName}
            onChange={e => setNewFieldName(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs rounded-md border bg-background outline-none focus:ring-1 focus:ring-primary/30 transition-shadow"
          />
          <input
            type="text"
            placeholder="表达式: [字段A] + [字段B]"
            value={newFieldExpr}
            onChange={e => setNewFieldExpr(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs rounded-md border bg-background outline-none focus:ring-1 focus:ring-primary/30 font-mono transition-shadow"
            onKeyDown={e => e.key === 'Enter' && handleAddCalcField()}
          />
          <Button variant="outline" size="sm" className="w-full" onClick={handleAddCalcField}>
            <Plus className="w-3 h-3 mr-1" />
            添加计算字段
          </Button>
        </div>

        {availableFieldNames.length > 0 && (
          <div className="mt-2 p-2 rounded-md bg-muted/30">
            <p className="text-[10px] text-muted-foreground mb-1">可用字段名:</p>
            <div className="flex flex-wrap gap-1">
              {availableFieldNames.map(name => (
                <span
                  key={name}
                  className="text-[10px] px-1.5 py-0.5 rounded bg-primary/5 text-primary cursor-pointer hover:bg-primary/10 transition-colors"
                  onClick={() => setNewFieldExpr(prev => prev + `[${name}]`)}
                >
                  [{name}]
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Join config */}
      {files.length >= 2 && (
        <div className="p-3">
          <div className="flex items-center gap-1.5 mb-3">
            <Link2 className="w-3.5 h-3.5 text-primary" />
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              表关联
            </h3>
          </div>

          {/* Existing joins */}
          {joinConfigs.length > 0 && (
            <div className="space-y-2 mb-3">
              {joinConfigs.map((jc, idx) => {
                const leftFile = files.find(f => f.id === jc.leftFileId)
                const rightFile = files.find(f => f.id === jc.rightFileId)
                return (
                  <div key={idx} className="flex items-center gap-2 p-2 rounded-lg bg-muted/50 text-xs group">
                    <div className="flex-1 min-w-0">
                      <span className="font-medium">{leftFile?.name.replace(/\.\w+$/, '')}</span>
                      <span className="text-muted-foreground mx-1">.{jc.leftField}</span>
                      <span className="text-primary mx-1">=</span>
                      <span className="font-medium">{rightFile?.name.replace(/\.\w+$/, '')}</span>
                      <span className="text-muted-foreground mx-1">.{jc.rightField}</span>
                    </div>
                    <button onClick={() => removeJoinConfig(idx)} className="opacity-0 group-hover:opacity-100 transition-opacity">
                      <X className="w-3 h-3 text-muted-foreground hover:text-destructive" />
                    </button>
                  </div>
                )
              })}
            </div>
          )}

          {/* New join form */}
          <div className="space-y-2">
            <select
              value={joinLeftFile}
              onChange={e => { setJoinLeftFile(e.target.value); setJoinLeftField('') }}
              className="w-full px-2.5 py-1.5 text-xs rounded-md border bg-background outline-none"
            >
              <option value="">左表...</option>
              {files.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
            {joinLeftFile && (
              <select
                value={joinLeftField}
                onChange={e => setJoinLeftField(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-md border bg-background outline-none"
              >
                <option value="">左表关联字段...</option>
                {leftFileFields.map(f => <option key={f.name} value={f.name}>{f.name}</option>)}
              </select>
            )}
            <select
              value={joinRightFile}
              onChange={e => { setJoinRightFile(e.target.value); setJoinRightField('') }}
              className="w-full px-2.5 py-1.5 text-xs rounded-md border bg-background outline-none"
            >
              <option value="">右表...</option>
              {files.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
            {joinRightFile && (
              <select
                value={joinRightField}
                onChange={e => setJoinRightField(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-md border bg-background outline-none"
              >
                <option value="">右表关联字段...</option>
                {rightFileFields.map(f => <option key={f.name} value={f.name}>{f.name}</option>)}
              </select>
            )}
            <Button variant="outline" size="sm" className="w-full" onClick={handleAddJoin}>
              <Link2 className="w-3 h-3 mr-1" />
              添加关联
            </Button>
          </div>
        </div>
      )}
    </aside>
  )
}
