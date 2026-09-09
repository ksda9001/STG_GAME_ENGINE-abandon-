import React from 'react';
import { CustomGaugeConfig, GaugeRule } from '../../schema/types';
import { Plus, Trash2 } from 'lucide-react';

interface CustomGaugeEditorProps {
  customGauges: CustomGaugeConfig[];
  onChange: (updatedGauges: CustomGaugeConfig[]) => void;
}

export const CustomGaugeEditor: React.FC<CustomGaugeEditorProps> = ({
  customGauges,
  onChange,
}) => {
  const handleAddGauge = () => {
    const newGauge: CustomGaugeConfig = {
      id: `gauge_${Date.now()}`,
      name: '能量槽',
      minValue: 0,
      maxValue: 100,
      initialValue: 0,
      color: '#ffd700',
      showInHud: true,
      rules: [{ trigger: 'on_graze', delta: 2 }],
    };
    onChange([...customGauges, newGauge]);
  };

  const handleDeleteGauge = (index: number) => {
    onChange(customGauges.filter((_, i) => i !== index));
  };

  const updateGauge = (index: number, updates: Partial<CustomGaugeConfig>) => {
    const updated = [...customGauges];
    updated[index] = { ...updated[index], ...updates };
    onChange(updated);
  };

  return (
    <div className="space-y-4 text-xs font-mono select-none">
      <div className="flex justify-between items-center border-b border-white/10 pb-2">
        <span className="text-xs font-bold text-cyan-400">
          自定义计量槽 (CUSTOM GAUGES / METERS)
        </span>
        <button
          onClick={handleAddGauge}
          className="px-2 py-1 bg-cyan-600 hover:bg-cyan-500 text-white rounded flex items-center gap-1 cursor-pointer"
        >
          <Plus size={11} />
          <span>新建计量槽</span>
        </button>
      </div>

      <div className="space-y-3">
        {customGauges.length === 0 ? (
          <div className="text-gray-500 text-center py-6 italic">
            暂无自定义计量槽（可用于添加怒气、能量、护盾、极度等扩展玩法）
          </div>
        ) : (
          customGauges.map((gauge, gIdx) => (
            <div key={gauge.id || gIdx} className="bg-[#120e24] p-3 rounded border border-white/10 space-y-2.5">
              <div className="flex justify-between items-center">
                <input
                  type="text"
                  value={gauge.name}
                  onChange={e => updateGauge(gIdx, { name: e.target.value })}
                  className="bg-transparent text-cyan-300 font-bold focus:outline-none w-32 border-b border-white/20"
                />
                <button
                  onClick={() => handleDeleteGauge(gIdx)}
                  className="text-gray-400 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 size={12} />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="text-gray-400 text-[10px]">最小值</label>
                  <input
                    type="number"
                    value={gauge.minValue}
                    onChange={e => updateGauge(gIdx, { minValue: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-[#1b1535] border border-white/15 rounded px-1.5 py-1 text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-gray-400 text-[10px]">最大值</label>
                  <input
                    type="number"
                    value={gauge.maxValue}
                    onChange={e => updateGauge(gIdx, { maxValue: parseFloat(e.target.value) || 100 })}
                    className="w-full bg-[#1b1535] border border-white/15 rounded px-1.5 py-1 text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-gray-400 text-[10px]">槽色彩</label>
                  <input
                    type="color"
                    value={gauge.color || '#ffd700'}
                    onChange={e => updateGauge(gIdx, { color: e.target.value })}
                    className="w-full h-7 rounded border border-white/15 bg-transparent cursor-pointer"
                  />
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
