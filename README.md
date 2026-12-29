# SlideFlow — AI 演示文稿生成工具

SlideFlow 是一款基于 Anna AI 平台开发的 PPT 生成应用。
用户只需通过自然语言描述主题、页数、受众和风格，即可生成演示文稿，支持在线预览、文字编辑和 PPTX 下载。

## 核心功能

- AI 自动规划演示文稿结构与内容
- 支持四种配色主题及 3～12 页幻灯片生成
- 在线预览、翻页与文字编辑
- 导出可编辑的 PPTX 文件
- AI 输出校验与异常处理

## 技术栈

- HTML、CSS、JavaScript
- Anna App SDK、Anna LLM
- PptxGenJS

## 实现原理

通过 Anna LLM 将用户需求转换为结构化 JSON，
由 JavaScript 完成数据校验、页面渲染和状态管理，
最终通过 PptxGenJS 生成 PPTX 文件。

单次生成仅发起一次模型请求，预览、编辑和导出无需额外消耗 AI 额度。

## 本地运行

环境要求：Node.js 22+、uv。

安装依赖：

```bash
npm install -g @anna-ai/cli
npm ci
```

登录 Anna Staging 平台：

```bash
anna-app login --host https://staging.anna.partners
```

启动应用：

```bash
anna-app dev --llm-account https://staging.anna.partners
```

离线示例模式：

```bash
anna-app dev --no-llm
```

访问 http://localhost:5180
