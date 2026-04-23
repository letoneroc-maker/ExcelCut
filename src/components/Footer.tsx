import { MessageCircle } from 'lucide-react'

export function Footer() {
  return (
    <footer className="border-t bg-card px-4 py-2 flex items-center justify-center gap-3 text-[11px] text-muted-foreground shrink-0">
      <span>本工具由 AI 开发，请合法使用</span>
      <span className="text-border">|</span>
      <span className="inline-flex items-center gap-1">
        <MessageCircle className="w-3 h-3" />
        使用中遇到问题可添加微信 <span className="font-medium text-primary select-all">ROOOXO</span> 反馈
      </span>
    </footer>
  )
}
