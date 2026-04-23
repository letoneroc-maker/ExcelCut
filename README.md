# ExPierceViz

<div align="center">

**一表穿透，数显万象**

*One table to pierce through, data reveals all*

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows-blue.svg)](https://github.com/letoneroc-maker/ExcelCut/releases)

</div>

---

## 简介 / Introduction

ExPierceViz 是一款功能强大的 Excel 数据可视化工具，可帮助您快速上传 Excel 文件、组合数据、创建图表并导出分析结果。

ExPierceViz is a powerful Excel data visualization tool that helps you quickly upload Excel files, compose data, create charts, and export analysis results.

---

## 功能特点 / Features

### 数据处理 / Data Processing

| 功能 / Feature | 描述 / Description |
|----------------|-------------------|
| 📁 多文件上传 / Multi-file Upload | 支持上传多个 Excel 文件 (.xlsx, .xls, .csv) |
| 🔗 字段拖拽 / Drag & Drop Fields | 从左侧面板拖拽字段到工作区自由组合 |
| 🔢 字段运算 / Field Arithmetic | 支持四则运算和跨表计算，如 `[销售额] - [成本]` |
| 🔄 行列转置 / Transposed Data | 自动检测并处理行列转置格式数据 |
| 📊 统计聚合 / Statistics Aggregation | 支持计数/求和/均值/最大/最小统计 |

### 数据可视化 / Data Visualization

| 图表类型 / Chart Type | 说明 / Description |
|------------------------|-------------------|
| 📊 柱状图 / Bar Chart | 展示分类数据对比 |
| 📈 折线图 / Line Chart | 展示趋势变化 |
| 🥧 饼图 / Pie Chart | 展示占比分布 |
| ⚪ 散点图 / Scatter Chart | 展示数据关联 |
| 📉 面积图 / Area Chart | 展示累积趋势 |
| 🔺 雷达图 / Radar Chart | 展示多维指标 |
| 🔻 漏斗图 / Funnel Chart | 展示转化流程 |
| 🟨 热力图 / Heatmap | 展示密度分布 |

### 导出功能 / Export

- 📋 **数据导出**：将组合后的数据导出为 Excel 文件（含统计行）
- 🖼️ **图表导出**：支持导出图表为 PNG 和 SVG 格式
- 📐 **尺寸调整**：可视化图表支持自由拖拽调整大小

---

## 技术栈 / Tech Stack

- **前端框架 / Frontend**: React 18 + TypeScript
- **构建工具 / Build Tool**: Vite 6
- **桌面应用 / Desktop**: Electron 33
- **图表库 / Chart Library**: Apache ECharts
- **Excel 处理 / Excel Processing**: SheetJS (xlsx)
- **样式 / Styling**: Tailwind CSS

---

## 下载使用 / Download

### Windows 版本 / Windows Version

点击下载 / Click to Download：

**[ExPierceViz-1.0.0-Win-Portable.exe](https://github.com/letoneroc-maker/ExcelCut/blob/main/releases/ExPierceViz-1.0.0-Win-Portable.exe)** (约 79MB / ~79MB)

> 💡 便携版，无需安装，双击即可运行

> 💡 Portable version, no installation required, double-click to run

### 使用说明 / Usage

1. 下载并运行 `.exe` 文件
2. 上传 Excel 文件
3. 从左侧拖拽字段到上方列区域
4. 在右侧创建计算字段（如 `[销售额] + [利润]`）
5. 切换到可视化页面创建图表
6. 导出数据或图表

---

## 项目结构 / Project Structure

```
ExcelCut/
├── src/
│   ├── components/      # React 组件 / React components
│   │   ├── DataWorkspace.tsx    # 数据工作区 / Data workspace
│   │   ├── VizPage.tsx         # 可视化页面 / Visualization page
│   │   ├── ConfigPanel.tsx     # 配置面板 / Configuration panel
│   │   ├── FilePanel.tsx       # 文件面板 / File panel
│   │   └── ...
│   ├── store/           # 状态管理 / State management
│   ├── lib/             # 工具函数 / Utilities
│   │   └── excel.ts     # Excel 解析与合成 / Excel parsing & composing
│   └── types/           # 类型定义 / Type definitions
├── electron/            # Electron 主进程 / Electron main process
└── release-v2/          # 构建输出 / Build output
```

---

## 开发说明 / Development

```bash
# 安装依赖 / Install dependencies
npm install

# 开发模式 / Development mode
npm run dev

# 构建 Windows 版本 / Build for Windows
npm run dist:win

# 构建 Mac 版本 / Build for Mac
npm run dist:mac
```

---

## 许可证 / License

MIT License - 详见 [LICENSE](LICENSE) 文件

---

本工具由 AI 开发，请合法使用。使用中遇到问题可添加微信 **ROOOXO** 反馈。

*This tool is developed with AI. Please use it legally. For issues, contact WeChat: ROOOXO*

---

**🤖 Generated with [Qoder](https://qoder.com)**
**🪄 LLM with [MinMax2.7](https://minimax.io)**
