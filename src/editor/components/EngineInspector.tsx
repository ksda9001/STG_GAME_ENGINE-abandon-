import React from 'react';
import { EngineConfig } from '../../schema/types';

interface EngineInspectorProps {
  engine: EngineConfig;
  onChange: (updatedEngine: EngineConfig) => void;
}

export const EngineInspector: React.FC<EngineInspectorProps> = ({ engine, onChange }) => {
  const updateEngine = (updates: Partial<EngineConfig>) => {
    onChange({ ...engine, ...updates });
  };

  return (
    <div className="space-y-4 text-xs font-mono select-none">
      <div className="text-xs font-bold text-cyan-400 border-b border-white/10 pb-2">
        弹幕引擎核心参数 (ENGINE SETTINGS)
      </div>

      <div className="bg-[#120e24] p-3 rounded border border-white/10 space-y-3">
        <div className="space-y-1">
          <label className="text-gray-400">弹幕池内存容量 (Pool Size)</label>
          <input
            type="number"
            min="1000"
            max="12000"
            step="1000"
            value={engine.bulletPoolSize}
            onChange={e => updateEngine({ bulletPoolSize: parseInt(e.target.value) || 6000 })}
            className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1.5 text-white"
          />
          <span className="text-[10px] text-gray-500">预分配平坦连续内存，确保 60fps 零 GC</span>
        </div>

        <div className="space-y-1">
          <label className="text-gray-400">空间网格单元格大小 (Cell Size, px)</label>
          <input
            type="number"
            min="16"
            max="64"
            step="8"
            value={engine.spatialGridCellSize}
            onChange={e => updateEngine({ spatialGridCellSize: parseInt(e.target.value) || 32 })}
            className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1.5 text-white"
          />
        </div>

        <div className="space-y-1">
          <label className="text-gray-400">越界回收边距 (Despawn Margin, px)</label>
          <input
            type="number"
            min="10"
            max="100"
            value={engine.bulletDespawnMargin}
            onChange={e => updateEngine({ bulletDespawnMargin: parseInt(e.target.value) || 40 })}
            className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1.5 text-white"
          />
        </div>
      </div>
    </div>
  );
};
