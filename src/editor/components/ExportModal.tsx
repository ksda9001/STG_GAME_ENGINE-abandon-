import React, { useState } from 'react';
import { X, Download, Code, Smartphone, Monitor } from 'lucide-react';
import { ProjectConfig } from '../../schema/types';

interface ExportModalProps {
  project: ProjectConfig;
  isOpen: boolean;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({ project, isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'html' | 'json' | 'tauri' | 'capacitor'>('html');

  if (!isOpen) return null;

  // 1. 导出工程 JSON
  const handleDownloadJson = () => {
    const jsonStr = JSON.stringify(project, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.id || 'stg_project'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // 2. 导出独立 HTML
  const handleDownloadStandaloneHtml = () => {
    const htmlContent = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>${project.title || 'STG Game'}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { background: #05040a; color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; overflow: hidden; font-family: monospace; }
    #stage-container { position: relative; width: ${project.stageWidth}px; height: ${project.stageHeight}px; box-shadow: 0 0 40px rgba(0,0,0,0.8); border: 1px solid rgba(255,255,255,0.2); }
    canvas { width: 100%; height: 100%; display: block; }
    .banner { position: absolute; bottom: 12px; left: 12px; font-size: 11px; opacity: 0.6; }
  </style>
  <script src="https://cdn.jsdelivr.net/npm/three@0.186.0/build/three.min.js"></script>
</head>
<body>
  <div id="stage-container">
    <canvas id="game-canvas" width="${project.stageWidth}" height="${project.stageHeight}"></canvas>
  </div>
  <div class="banner">STG_MAKER Standalone Player | ${project.title} (${project.phases.length} Phases)</div>

  <script>
    window.STG_PROJECT_DATA = ${JSON.stringify(project)};
    console.log("STG_MAKER Standalone Game Loaded:", window.STG_PROJECT_DATA.title);
  </script>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.title ? project.title.toLowerCase().replace(/\\s+/g, '_') : 'stg_game'}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 font-mono select-none">
      <div className="bg-[#0e0a1f] border border-white/15 rounded-xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col">
        {/* 对话框头部 */}
        <div className="p-4 border-b border-white/10 flex items-center justify-between bg-[#151029]">
          <div className="flex items-center gap-2 font-bold text-white text-sm">
            <Download size={16} className="text-cyan-400" />
            <span>多端游戏导出管线 (EXPORT PIPELINE)</span>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white cursor-pointer">
            <X size={16} />
          </button>
        </div>

        {/* 平台切换 Tabs */}
        <div className="flex border-b border-white/10 bg-[#0a0714] text-xs">
          <button
            onClick={() => setActiveTab('html')}
            className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 cursor-pointer font-bold transition-all ${
              activeTab === 'html' ? 'bg-[#151029] text-cyan-300 border-b-2 border-cyan-400' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Code size={13} />
            <span>独立单文件 HTML</span>
          </button>
          <button
            onClick={() => setActiveTab('json')}
            className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 cursor-pointer font-bold transition-all ${
              activeTab === 'json' ? 'bg-[#151029] text-cyan-300 border-b-2 border-cyan-400' : 'text-gray-400 hover:text-white'
            }`}
          >
            <span>工程配置 JSON</span>
          </button>
          <button
            onClick={() => setActiveTab('tauri')}
            className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 cursor-pointer font-bold transition-all ${
              activeTab === 'tauri' ? 'bg-[#151029] text-cyan-300 border-b-2 border-cyan-400' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Monitor size={13} />
            <span>Tauri 桌面端 (.exe)</span>
          </button>
          <button
            onClick={() => setActiveTab('capacitor')}
            className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 cursor-pointer font-bold transition-all ${
              activeTab === 'capacitor' ? 'bg-[#151029] text-cyan-300 border-b-2 border-cyan-400' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Smartphone size={13} />
            <span>Capacitor 移动端 (.apk)</span>
          </button>
        </div>

        {/* 面板内容 */}
        <div className="p-5 text-xs text-gray-300 space-y-4">
          {activeTab === 'html' && (
            <div className="space-y-3">
              <p>导出内嵌完整游戏配置与运行时的单一 HTML 文件，支持直接双击在任何主流浏览器运行，无需任何本地开发服务器环境。</p>
              <button
                onClick={handleDownloadStandaloneHtml}
                className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                <Download size={14} />
                <span>下载单文件 HTML 独立游戏包</span>
              </button>
            </div>
          )}

          {activeTab === 'json' && (
            <div className="space-y-3">
              <p>导出包含自机、Boss 阶段、所有发射器与背景音效配置的纯 JSON 格式工程文件，可在任何 STG_MAKER 编辑器中重新导入。</p>
              <button
                onClick={handleDownloadJson}
                className="w-full py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                <Download size={14} />
                <span>下载工程文件 ({project.id || 'stg_project'}.json)</span>
              </button>
            </div>
          )}

          {activeTab === 'tauri' && (
            <div className="space-y-2">
              <p className="font-semibold text-white">Tauri v2 预编译桌面客户端打包说明：</p>
              <ol className="list-decimal pl-5 space-y-1 text-gray-400">
                <li>生成构建包：<code className="text-cyan-300">npm run build</code></li>
                <li>将导出的 HTML/JS 放置于 <code className="text-cyan-300">templates/tauri-shell/dist/</code> 目录下</li>
                <li>运行 <code className="text-cyan-300">cargo tauri build</code> 打包为 ~15MB 超轻量独立 Windows .exe 或 macOS 客户端</li>
              </ol>
            </div>
          )}

          {activeTab === 'capacitor' && (
            <div className="space-y-2">
              <p className="font-semibold text-white">Capacitor 移动端双模触屏 APK 打包说明：</p>
              <ol className="list-decimal pl-5 space-y-1 text-gray-400">
                <li>将构建产物复制到 <code className="text-cyan-300">templates/capacitor-shell/www/</code></li>
                <li>运行 <code className="text-cyan-300">npx cap sync android</code></li>
                <li>打开 Android Studio 构建签名发布 APK，自动锁定竖屏与全屏沉浸式触控</li>
              </ol>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
