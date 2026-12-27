# STG Maker（早期引擎原型）

简体中文 | [English](README.en.md)

这是一个数据驱动的弹幕射击游戏（STG）制作工具与可视化编辑器的早期原型，不是单独的成品游戏。仓库名称标明为 abandon，按存档原型阅读，不承诺继续维护。后续开发设计见 [DEVELOPMENT.md](DEVELOPMENT.md)，其中的性能指标和多端导出计划是**设计目标**，并非当前版本的验证结果。

## 当前源码

- React / TypeScript / Vite 前端，包含编辑器和预览入口（`src/App.tsx`）。
- 通过数据配置组织攻击阶段、发射器、Boss/玩家、背景、音频、HUD、输入、公告及自定义槽。
- `src/runtime/` 包含游戏运行时，`src/schema/` 存放类型与示例配置。
- `src/editor/` 包含编辑面板；`src/mcp/` 为外部 AI 接入的实验模块。

## 本地开发

安装可运行仓库中 Vite 8 与 TypeScript 工具链的 Node.js/npm，进入仓库目录，从锁文件安装依赖：

```bash
npm ci
npm run dev
```

其他脚本：

| 命令 | 作用 |
|---|---|
| `npm run build` | TypeScript 编译并通过 Vite 打包 |
| `npm run preview` | 预览本地构建 |
| `npm run mcp` | 启动实验性 MCP 入口（tsx） |

这些是 package.json 中声明的命令；未在本次文档更新中执行构建。没有发布安装包、平台兼容性或 60 FPS 指标的验证结论。有关数据、运行时、编辑器、AI 接入、触屏、音频与导出设计，参见 [设计规范](DEVELOPMENT.md)。

## 许可证

仓库根目录未提供 LICENSE 文件；分发或复用前请向权利人确认授权。
