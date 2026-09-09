import React from 'react';
import { Plus, Trash2, ChevronUp, ChevronDown, Layers } from 'lucide-react';
import { PhaseConfig, ProjectConfig } from '../../schema/types';

interface PhaseListPanelProps {
  project: ProjectConfig;
  onSelectPhase: (index: number) => void;
  onAddPhase: () => void;
  onDeletePhase: (index: number) => void;
  onMovePhase: (index: number, direction: 'up' | 'down') => void;
}

export const PhaseListPanel: React.FC<PhaseListPanelProps> = ({
  project,
  onSelectPhase,
  onAddPhase,
  onDeletePhase,
  onMovePhase,
}) => {
  return (
    <div className="w-56 h-full bg-[#0d0a1a] border-r border-white/10 flex flex-col select-none">
      {/* 头部标题与新建按钮 */}
      <div className="p-3 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold text-gray-200">
          <Layers size={15} className="text-cyan-400" />
          <span>PHASES ({project.phases.length})</span>
        </div>
        <button
          onClick={onAddPhase}
          className="p-1.5 bg-cyan-600/80 hover:bg-cyan-500 text-white rounded cursor-pointer transition-all"
          title="新建攻击阶段"
        >
          <Plus size={14} />
        </button>
      </div>

      {/* 阶段列表条目 */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {project.phases.length === 0 ? (
          <div className="text-center text-xs text-gray-500 py-8 italic">
            暂无阶段，点击上方 + 添加
          </div>
        ) : (
          project.phases.map((phase, idx) => {
            const isSelected = idx === project.currentPhaseIndex;
            return (
              <div
                key={phase.id || idx}
                onClick={() => onSelectPhase(idx)}
                className={`p-2.5 rounded border transition-all cursor-pointer flex flex-col gap-1 ${
                  isSelected
                    ? 'bg-cyan-950/60 border-cyan-500/80 text-white shadow-md'
                    : 'bg-[#151128]/60 border-white/5 text-gray-300 hover:bg-[#1f193d]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono text-cyan-400 font-semibold">
                    #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1 opacity-80 hover:opacity-100" onClick={e => e.stopPropagation()}>
                    <button
                      disabled={idx === 0}
                      onClick={() => onMovePhase(idx, 'up')}
                      className="p-0.5 hover:text-white disabled:opacity-20 cursor-pointer"
                    >
                      <ChevronUp size={13} />
                    </button>
                    <button
                      disabled={idx === project.phases.length - 1}
                      onClick={() => onMovePhase(idx, 'down')}
                      className="p-0.5 hover:text-white disabled:opacity-20 cursor-pointer"
                    >
                      <ChevronDown size={13} />
                    </button>
                    <button
                      onClick={() => onDeletePhase(idx)}
                      className="p-0.5 hover:text-rose-400 text-gray-400 cursor-pointer ml-1"
                      title="删除阶段"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <div className="text-xs font-semibold truncate leading-tight">
                  {phase.name || `Phase ${idx + 1}`}
                </div>

                <div className="flex justify-between items-center text-[10px] text-gray-400 font-mono mt-0.5">
                  <span>{phase.bossName || 'Boss'}</span>
                  <span className="text-emerald-400">{phase.emitters.length} Emitters</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
