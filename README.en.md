# STG Maker (early engine prototype)

[简体中文](README.md) | English

An early data-driven shoot-'em-up (STG / danmaku) authoring-engine prototype and visual studio, rather than a finished game. The repository name marks it as abandoned; treat it as an archived prototype, not an actively maintained release. [DEVELOPMENT.md](DEVELOPMENT.md) describes the design goals, not verified performance, final platform support, or shipping deliverables.

## Project layout

- React, TypeScript and Vite frontend; `src/App.tsx` wires the editor and preview.
- Inspector panels model attack phases, emitters, boss/player settings, backgrounds, audio, HUD, input, announcements and custom gauges.
- `src/schema/` contains configuration types and example presets.
- `src/runtime/` houses the runtime; `src/editor/` the editor; `src/mcp/` experimental AI integration.

## Local development

Install Node.js/npm compatible with the pinned Vite 8 and TypeScript toolchain, then run from the repository root:

```bash
npm ci
npm run dev
```

Other declared scripts: `npm run build` (TypeScript/Vite build), `npm run preview` (preview build), and `npm run mcp` (experimental MCP entry via tsx). These are the manifest's commands, not tests executed during this documentation refresh. Read [the development specification](DEVELOPMENT.md) for the proposed data protocol, runtime, IDE, AI, touch, audio and export architecture.

## License

No LICENSE file is provided at the repository root. Check rights with the owner before copying or redistributing.
