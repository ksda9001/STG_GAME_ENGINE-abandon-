import React, { useState, useRef } from 'react';
import {
  FolderPlus,
  FolderOpen,
  FileCode,
  Download,
  Settings,
  HelpCircle,
} from 'lucide-react';
import { ProjectConfig, EmitterConfig, PhaseConfig } from './schema/types';
import { DEMO_PROJECT, EMPTY_PROJECT } from './schema/presets';
import { GameEngine } from './runtime/GameEngine';

import { Viewport } from './editor/components/Viewport';
import { PhaseListPanel } from './editor/components/PhaseListPanel';
import { PhaseInspector } from './editor/components/PhaseInspector';
import { EmitterInspector } from './editor/components/EmitterInspector';
import { BossInspector } from './editor/components/BossInspector';
import { PlayerInspector } from './editor/components/PlayerInspector';
import { BackgroundEditor } from './editor/components/BackgroundEditor';
import { AudioEditor } from './editor/components/AudioEditor';
import { HudInspector } from './editor/components/HudInspector';
import { InputInspector } from './editor/components/InputInspector';
import { EngineInspector } from './editor/components/EngineInspector';
import { AnnouncementEditor } from './editor/components/AnnouncementEditor';
import { CustomGaugeEditor } from './editor/components/CustomGaugeEditor';
import { ExportModal } from './editor/components/ExportModal';
import { AiCopilotPanel } from './editor/components/AiCopilotPanel';

type InspectorTab =
  | 'phase'
  | 'emitters'
  | 'boss'
  | 'player'
  | 'background'
  | 'audio'
  | 'hud'
  | 'input'
  | 'engine'
  | 'announcement'
  | 'gauge';

export const App: React.FC = () => {
  const [project, setProject] = useState<ProjectConfig>(DEMO_PROJECT);
  const [activeTab, setActiveTab] = useState<InspectorTab>('emitters');
  const [isExportOpen, setIsExportOpen] = useState(false);
  const engineRef = useRef<GameEngine | null>(null);

  const currentPhase = project.phases[project.currentPhaseIndex] || null;

  // 阶段选择与操作
  const handleSelectPhase = (index: number) => {
    setProject(prev => ({
      ...prev,
      currentPhaseIndex: index,
    }));
  };

  const handleAddPhase = () => {
    const newPhase: PhaseConfig = {
      id: `phase_${Date.now()}`,
      name: `阶段 ${project.phases.length + 1}`,
      subtitle: 'New Attack Phase',
      bossName: currentPhase?.bossName || 'Nexus Core',
      duration: 45,
      health: 3000,
      clearBonus: 10000000,
      boss: {
        hitRadius: 28,
        defaultColor: '#00e5ff',
        movement: {
          type: 'hover',
          hoverCenterX: project.stageWidth / 2,
          hoverCenterY: 110,
          hoverAmplitudeX: 80,
          hoverAmplitudeY: 15,
          hoverSpeedX: 0.02,
          hoverSpeedY: 0.03,
        },
      },
      emitters: [
        {
          id: `emitter_${Date.now()}`,
          name: '基础环形弹',
          pattern: 'ring',
          bulletShape: 'circle_small',
          color: 'cyan',
          ways: 12,
          rings: 1,
          ringInterval: 0,
          spreadAngle: 360,
          speed: 2.2,
          speedAcc: 0,
          angle: 0,
          angleVelocity: 0,
          interval: 25,
          delay: 0,
          duration: -1,
          offsetX: 0,
          offsetY: 0,
          actions: [],
        },
      ],
      background: {
        ambientColor: '#07050d',
        layers: [],
      },
      announcement: {
        enabled: true,
        style: 'banner_slide',
        durationFrames: 160,
        backgroundColor: '#1b0d3a',
        textColor: '#00e5ff',
        showBossName: true,
        showClearBonus: true,
        iconText: '★',
        iconColor: '#00e5ff',
      },
    };

    setProject(prev => ({
      ...prev,
      phases: [...prev.phases, newPhase],
      currentPhaseIndex: prev.phases.length,
    }));
  };

  const handleDeletePhase = (index: number) => {
    if (project.phases.length <= 1) return;
    setProject(prev => {
      const nextPhases = prev.phases.filter((_, i) => i !== index);
      const nextIdx = Math.min(prev.currentPhaseIndex, nextPhases.length - 1);
      return {
        ...prev,
        phases: nextPhases,
        currentPhaseIndex: nextIdx,
      };
    });
  };

  const handleMovePhase = (index: number, direction: 'up' | 'down') => {
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= project.phases.length) return;

    setProject(prev => {
      const nextPhases = [...prev.phases];
      const temp = nextPhases[index];
      nextPhases[index] = nextPhases[target];
      nextPhases[target] = temp;
      return {
        ...prev,
        phases: nextPhases,
        currentPhaseIndex: target,
      };
    });
  };

  const handleUpdateCurrentPhase = (updatedPhase: PhaseConfig) => {
    setProject(prev => {
      const nextPhases = [...prev.phases];
      nextPhases[prev.currentPhaseIndex] = updatedPhase;
      return {
        ...prev,
        phases: nextPhases,
      };
    });
  };

  // 即时试射发射器
  const handleFireEmitter = (emitter: EmitterConfig) => {
    if (engineRef.current) {
      engineRef.current.fireEmitter(emitter);
    }
  };

  // AI 添加发射器
  const handleAiAddEmitter = (emitter: EmitterConfig) => {
    if (!currentPhase) return;
    handleUpdateCurrentPhase({
      ...currentPhase,
      emitters: [...currentPhase.emitters, emitter],
    });
  };

  // 导入 JSON
  const handleLoadJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const loaded = JSON.parse(ev.target?.result as string);
        if (loaded && loaded.stageWidth && loaded.phases) {
          setProject(loaded);
        }
      } catch {
        alert('无效的项目 JSON 文件');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="w-screen h-screen flex flex-col bg-[#07050d] text-[#e2daf0] overflow-hidden select-none font-sans">
      {/* 顶部主导航条 */}
      <header className="h-12 border-b border-white/10 bg-[#0d091a] px-4 flex items-center justify-between z-30">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 font-black text-cyan-400 text-sm tracking-wider font-mono">
            <div className="w-6 h-6 rounded bg-gradient-to-tr from-cyan-600 to-blue-500 flex items-center justify-center text-white text-xs">
              S
            </div>
            <span>STG_MAKER STUDIO</span>
          </div>

          <div className="h-4 w-px bg-white/20" />

          {/* 工程标题输入框 */}
          <input
            type="text"
            value={project.title}
            onChange={e => setProject(prev => ({ ...prev, title: e.target.value }))}
            className="bg-black/30 border border-white/10 rounded px-2.5 py-1 text-xs text-white focus:outline-none focus:border-cyan-400 w-52 font-mono"
            title="点击修改游戏工程标题"
          />
        </div>

        {/* 顶部右侧全局操作按钮 */}
        <div className="flex items-center gap-2 text-xs font-mono">
          <button
            onClick={() => setProject(EMPTY_PROJECT)}
            className="px-2.5 py-1 bg-white/5 hover:bg-white/15 text-gray-300 rounded flex items-center gap-1.5 cursor-pointer"
            title="清空画布新建工程"
          >
            <FolderPlus size={13} />
            <span>空白工程</span>
          </button>

          <button
            onClick={() => setProject(DEMO_PROJECT)}
            className="px-2.5 py-1 bg-white/5 hover:bg-white/15 text-gray-300 rounded flex items-center gap-1.5 cursor-pointer"
            title="载入官方演示工程"
          >
            <FolderOpen size={13} />
            <span>载入演示</span>
          </button>

          <label className="px-2.5 py-1 bg-white/5 hover:bg-white/15 text-gray-300 rounded flex items-center gap-1.5 cursor-pointer">
            <FileCode size={13} />
            <span>打开 JSON</span>
            <input type="file" accept=".json" onChange={handleLoadJson} className="hidden" />
          </label>

          <button
            onClick={() => setIsExportOpen(true)}
            className="px-3 py-1 bg-cyan-600 hover:bg-cyan-500 text-white rounded font-bold flex items-center gap-1.5 cursor-pointer shadow"
          >
            <Download size={13} />
            <span>导出游戏...</span>
          </button>
        </div>
      </header>

      {/* 主界面三栏布局 */}
      <div className="flex-1 flex overflow-hidden">
        {/* 左侧栏: 阶段列表 */}
        <PhaseListPanel
          project={project}
          onSelectPhase={handleSelectPhase}
          onAddPhase={handleAddPhase}
          onDeletePhase={handleDeletePhase}
          onMovePhase={handleMovePhase}
        />

        {/* 中间主要区域: 游戏舞台视口 */}
        <Viewport
          project={project}
          onEngineReady={engine => {
            engineRef.current = engine;
          }}
          onUpdateInput={updatedInput => {
            setProject(prev => ({
              ...prev,
              input: { ...prev.input, ...updatedInput },
            }));
          }}
        />

        {/* 右侧栏: 多标签属性检查器 */}
        <div className="w-80 h-full bg-[#0d091a] border-l border-white/10 flex flex-col">
          {/* 属性标签切换栏 */}
          <div className="flex flex-wrap border-b border-white/10 bg-[#090614] text-[11px] font-mono">
            {[
              { id: 'emitters', label: '发射器' },
              { id: 'phase', label: '阶段' },
              { id: 'boss', label: 'Boss' },
              { id: 'player', label: '自机' },
              { id: 'background', label: '背景' },
              { id: 'audio', label: '音频' },
              { id: 'hud', label: 'HUD' },
              { id: 'input', label: '输入' },
              { id: 'engine', label: '引擎' },
              { id: 'announcement', label: '横幅' },
              { id: 'gauge', label: '槽位' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as InspectorTab)}
                className={`flex-1 py-1.5 px-2 text-center cursor-pointer border-b-2 transition-all ${
                  activeTab === tab.id
                    ? 'border-cyan-400 text-cyan-300 font-bold bg-[#140f28]'
                    : 'border-transparent text-gray-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* 属性检查器内容容器 */}
          <div className="flex-1 overflow-y-auto p-3.5">
            {activeTab === 'emitters' && currentPhase && (
              <EmitterInspector
                emitters={currentPhase.emitters}
                onChange={emitters => handleUpdateCurrentPhase({ ...currentPhase, emitters })}
                onFireEmitter={handleFireEmitter}
              />
            )}

            {activeTab === 'phase' && currentPhase && (
              <PhaseInspector
                phase={currentPhase}
                onChange={handleUpdateCurrentPhase}
              />
            )}

            {activeTab === 'boss' && currentPhase && (
              <BossInspector
                boss={currentPhase.boss}
                onChange={boss => handleUpdateCurrentPhase({ ...currentPhase, boss })}
              />
            )}

            {activeTab === 'player' && (
              <PlayerInspector
                player={project.player}
                onChange={player => setProject(prev => ({ ...prev, player }))}
              />
            )}

            {activeTab === 'background' && currentPhase && (
              <BackgroundEditor
                background={currentPhase.background}
                onChange={background => handleUpdateCurrentPhase({ ...currentPhase, background })}
              />
            )}

            {activeTab === 'audio' && (
              <AudioEditor
                audio={project.audio}
                onChange={audio => setProject(prev => ({ ...prev, audio }))}
              />
            )}

            {activeTab === 'hud' && (
              <HudInspector
                hud={project.hud}
                onChange={hud => setProject(prev => ({ ...prev, hud }))}
              />
            )}

            {activeTab === 'input' && (
              <InputInspector
                input={project.input}
                onChange={input => setProject(prev => ({ ...prev, input }))}
              />
            )}

            {activeTab === 'engine' && (
              <EngineInspector
                engine={project.engine}
                onChange={engine => setProject(prev => ({ ...prev, engine }))}
              />
            )}

            {activeTab === 'announcement' && currentPhase && (
              <AnnouncementEditor
                announcement={currentPhase.announcement}
                onChange={announcement => handleUpdateCurrentPhase({ ...currentPhase, announcement })}
              />
            )}

            {activeTab === 'gauge' && (
              <CustomGaugeEditor
                customGauges={project.customGauges || []}
                onChange={customGauges => setProject(prev => ({ ...prev, customGauges }))}
              />
            )}
          </div>
        </div>
      </div>

      {/* 底部折叠式 AI 对话面板 */}
      <AiCopilotPanel
        onAddEmitterToCurrentPhase={handleAiAddEmitter}
        onPreviewEmitter={handleFireEmitter}
        onCreatePhase={phase => handleAddPhase()}
      />

      {/* 多端导出模态框 */}
      <ExportModal
        project={project}
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
      />
    </div>
  );
};
