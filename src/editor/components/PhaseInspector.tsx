import React from 'react';
import { PhaseConfig } from '../../schema/types';

interface PhaseInspectorProps {
  phase: PhaseConfig;
  onChange: (updatedPhase: PhaseConfig) => void;
}

export const PhaseInspector: React.FC<PhaseInspectorProps> = ({ phase, onChange }) => {
  const updateField = <K extends keyof PhaseConfig>(key: K, value: PhaseConfig[K]) => {
    onChange({
      ...phase,
      [key]: value,
    });
  };

  return (
    <div className="space-y-4 text-xs font-mono select-none">
      <div className="text-xs font-bold text-cyan-400 border-b border-white/10 pb-2">
        阶段基本属性 (PHASE CONFIG)
      </div>

      <div className="space-y-1">
        <label className="text-gray-400">阶段全称 (Phase Name)</label>
        <input
          type="text"
          value={phase.name}
          onChange={e => updateField('name', e.target.value)}
          className="w-full bg-[#120e24] border border-white/15 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-cyan-400"
        />
      </div>

      <div className="space-y-1">
        <label className="text-gray-400">副标题 / 出处 (Subtitle)</label>
        <input
          type="text"
          value={phase.subtitle || ''}
          onChange={e => updateField('subtitle', e.target.value)}
          placeholder="可选副标题"
          className="w-full bg-[#120e24] border border-white/15 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-cyan-400"
        />
      </div>

      <div className="space-y-1">
        <label className="text-gray-400">Boss 名称 (Boss Name)</label>
        <input
          type="text"
          value={phase.bossName}
          onChange={e => updateField('bossName', e.target.value)}
          className="w-full bg-[#120e24] border border-white/15 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-cyan-400"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-gray-400">持续时间 (秒)</label>
          <input
            type="number"
            value={phase.duration}
            onChange={e => updateField('duration', Math.max(5, parseInt(e.target.value) || 30))}
            className="w-full bg-[#120e24] border border-white/15 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-cyan-400"
          />
        </div>

        <div className="space-y-1">
          <label className="text-gray-400">阶段血量 (HP)</label>
          <input
            type="number"
            value={phase.health}
            onChange={e => updateField('health', Math.max(100, parseInt(e.target.value) || 1000))}
            className="w-full bg-[#120e24] border border-white/15 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-cyan-400"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-gray-400">击破奖励分 (Clear Bonus)</label>
        <input
          type="number"
          value={phase.clearBonus}
          onChange={e => updateField('clearBonus', Math.max(0, parseInt(e.target.value) || 0))}
          className="w-full bg-[#120e24] border border-white/15 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-cyan-400"
        />
      </div>
    </div>
  );
};
