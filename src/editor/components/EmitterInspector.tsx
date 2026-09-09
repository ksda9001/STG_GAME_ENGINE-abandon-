import React, { useState } from 'react';
import { Plus, Trash2, Zap, Copy, Sparkles } from 'lucide-react';
import {
  EmitterConfig,
  BulletShape,
  BulletColor,
  EmitterPattern,
  BulletAction,
} from '../../schema/types';
import { EMITTER_TEMPLATES } from '../../schema/presets';

interface EmitterInspectorProps {
  emitters: EmitterConfig[];
  onChange: (updatedEmitters: EmitterConfig[]) => void;
  onFireEmitter?: (emitter: EmitterConfig) => void;
}

const SHAPES: { id: BulletShape; label: string }[] = [
  { id: 'circle_small', label: '小圆点 (Small)' },
  { id: 'circle_mid', label: '中球 (Mid)' },
  { id: 'circle_big', label: '大玉 (Big)' },
  { id: 'rice', label: '米弹 (Rice)' },
  { id: 'needle', label: '针弹 (Needle)' },
  { id: 'scale', label: '鳞弹 (Scale)' },
  { id: 'star', label: '星弹 (Star)' },
  { id: 'butterfly', label: '蝶弹 (Butterfly)' },
  { id: 'laser_segment', label: '激光段 (Laser)' },
];

const COLORS: BulletColor[] = [
  'red',
  'dark_red',
  'orange',
  'yellow',
  'green',
  'cyan',
  'blue',
  'dark_blue',
  'purple',
  'magenta',
  'white',
  'black',
];

const PATTERNS: { id: EmitterPattern; label: string }[] = [
  { id: 'ring', label: '环形扩散 (Ring)' },
  { id: 'spiral', label: '连续螺旋 (Spiral)' },
  { id: 'spread', label: '固定扇面 (Spread)' },
  { id: 'aim_player', label: '单路自机狙 (Aim Player)' },
  { id: 'aim_spread', label: '自机狙扇面 (Aim Spread)' },
  { id: 'fibonacci', label: '斐波那契花开 (Fibonacci)' },
  { id: 'rose', label: '玫瑰线曲线 (Rose)' },
  { id: 'flower_burst', label: '炸裂花朵 (Burst)' },
];

export const EmitterInspector: React.FC<EmitterInspectorProps> = ({
  emitters,
  onChange,
  onFireEmitter,
}) => {
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const currentEmitter = emitters[selectedIndex];

  const updateSelected = (updates: Partial<EmitterConfig>) => {
    if (!currentEmitter) return;
    const updated = [...emitters];
    updated[selectedIndex] = { ...currentEmitter, ...updates };
    onChange(updated);
  };

  const handleAddEmitter = () => {
    const newEmitter: EmitterConfig = {
      id: `emitter_${Date.now()}`,
      name: `新发射器 ${emitters.length + 1}`,
      pattern: 'spiral',
      bulletShape: 'rice',
      color: 'cyan',
      ways: 8,
      rings: 1,
      ringInterval: 0,
      spreadAngle: 360,
      speed: 2.5,
      speedAcc: 0,
      angle: 0,
      angleVelocity: 2.0,
      interval: 8,
      delay: 0,
      duration: -1,
      offsetX: 0,
      offsetY: 0,
      actions: [],
    };
    const next = [...emitters, newEmitter];
    onChange(next);
    setSelectedIndex(next.length - 1);
  };

  const handleAddFromTemplate = (templateKey: string) => {
    const tmpl = EMITTER_TEMPLATES[templateKey];
    if (!tmpl) return;
    const newEmitter: EmitterConfig = {
      id: `emitter_${Date.now()}`,
      name: tmpl.name || '模板发射器',
      pattern: tmpl.pattern || 'ring',
      bulletShape: tmpl.bulletShape || 'circle_mid',
      color: tmpl.color || 'cyan',
      ways: tmpl.ways || 16,
      rings: tmpl.rings || 1,
      ringInterval: tmpl.ringInterval || 0,
      spreadAngle: tmpl.spreadAngle || 360,
      speed: tmpl.speed || 2.0,
      speedAcc: tmpl.speedAcc || 0,
      angle: tmpl.angle || 0,
      angleVelocity: tmpl.angleVelocity || 0,
      interval: tmpl.interval || 20,
      delay: tmpl.delay || 0,
      duration: tmpl.duration || -1,
      offsetX: tmpl.offsetX || 0,
      offsetY: tmpl.offsetY || 0,
      actions: tmpl.actions ? JSON.parse(JSON.stringify(tmpl.actions)) : [],
    };
    const next = [...emitters, newEmitter];
    onChange(next);
    setSelectedIndex(next.length - 1);
  };

  const handleDelete = (index: number) => {
    if (emitters.length <= 1) return;
    const next = emitters.filter((_, i) => i !== index);
    onChange(next);
    setSelectedIndex(Math.max(0, index - 1));
  };

  const handleDuplicate = () => {
    if (!currentEmitter) return;
    const dup: EmitterConfig = {
      ...JSON.parse(JSON.stringify(currentEmitter)),
      id: `emitter_${Date.now()}`,
      name: `${currentEmitter.name} (Copy)`,
    };
    const next = [...emitters, dup];
    onChange(next);
    setSelectedIndex(next.length - 1);
  };

  // 动作队列操作
  const handleAddAction = () => {
    if (!currentEmitter) return;
    const newAction: BulletAction = {
      triggerFrame: 45,
      type: 'change_angle',
      value: 90,
    };
    updateSelected({
      actions: [...currentEmitter.actions, newAction],
    });
  };

  const handleDeleteAction = (actIdx: number) => {
    if (!currentEmitter) return;
    const nextActions = currentEmitter.actions.filter((_, i) => i !== actIdx);
    updateSelected({ actions: nextActions });
  };

  return (
    <div className="space-y-4 text-xs font-mono select-none">
      {/* 头部与操作按钮 */}
      <div className="flex items-center justify-between border-b border-white/10 pb-2">
        <span className="font-bold text-cyan-400">发射器调参 (EMITTERS)</span>
        <div className="flex gap-1.5">
          <button
            onClick={handleAddEmitter}
            className="px-2 py-1 bg-cyan-600 hover:bg-cyan-500 text-white rounded flex items-center gap-1 cursor-pointer"
            title="新建空白发射器"
          >
            <Plus size={12} />
            <span>新建</span>
          </button>
        </div>
      </div>

      {/* 快捷模板预设插入 */}
      <div className="bg-[#120e24] p-2 rounded border border-white/10">
        <div className="text-[10px] text-gray-400 mb-1.5 flex items-center gap-1">
          <Sparkles size={11} className="text-amber-400" />
          <span>从经典数学模板库插入:</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {Object.entries(EMITTER_TEMPLATES).map(([key, t]) => (
            <button
              key={key}
              onClick={() => handleAddFromTemplate(key)}
              className="px-1.5 py-0.5 bg-white/5 hover:bg-white/15 text-[10px] rounded border border-white/10 text-gray-300 cursor-pointer"
            >
              {t.name?.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* 发射器切换选项卡 */}
      <div className="flex flex-wrap gap-1.5 border-b border-white/10 pb-2">
        {emitters.map((e, idx) => (
          <button
            key={e.id}
            onClick={() => setSelectedIndex(idx)}
            className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer transition-all ${
              idx === selectedIndex
                ? 'bg-cyan-600 text-white shadow'
                : 'bg-white/5 text-gray-400 hover:bg-white/10'
            }`}
          >
            #{idx + 1} {e.name.slice(0, 8)}
          </button>
        ))}
      </div>

      {currentEmitter && (
        <div className="space-y-3.5">
          {/* 发射器操作栏 */}
          <div className="flex justify-between items-center bg-[#151029] p-2 rounded border border-white/10">
            <input
              type="text"
              value={currentEmitter.name}
              onChange={e => updateSelected({ name: e.target.value })}
              className="bg-transparent text-cyan-300 font-bold focus:outline-none text-xs w-36"
            />
            <div className="flex gap-2">
              {onFireEmitter && (
                <button
                  onClick={() => onFireEmitter(currentEmitter)}
                  className="px-2 py-0.5 bg-amber-600/80 hover:bg-amber-500 text-white rounded flex items-center gap-1 cursor-pointer text-[10px]"
                  title="即时试射一波预览"
                >
                  <Zap size={11} />
                  <span>试射</span>
                </button>
              )}
              <button
                onClick={handleDuplicate}
                className="p-1 text-gray-400 hover:text-white cursor-pointer"
                title="克隆发射器"
              >
                <Copy size={13} />
              </button>
              <button
                disabled={emitters.length <= 1}
                onClick={() => handleDelete(selectedIndex)}
                className="p-1 text-gray-400 hover:text-rose-400 disabled:opacity-20 cursor-pointer"
                title="删除发射器"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>

          {/* 阵列形态与子弹外形 */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-gray-400">发射阵列形态</label>
              <select
                value={currentEmitter.pattern}
                onChange={e => updateSelected({ pattern: e.target.value as EmitterPattern })}
                className="w-full bg-[#120e24] border border-white/15 rounded px-2 py-1 text-white focus:outline-none"
              >
                {PATTERNS.map(p => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-gray-400">子弹形态</label>
              <select
                value={currentEmitter.bulletShape}
                onChange={e => updateSelected({ bulletShape: e.target.value as BulletShape })}
                className="w-full bg-[#120e24] border border-white/15 rounded px-2 py-1 text-white focus:outline-none"
              >
                {SHAPES.map(s => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* 颜色选择器 */}
          <div className="space-y-1">
            <label className="text-gray-400">子弹色彩 ({currentEmitter.color})</label>
            <div className="flex flex-wrap gap-1.5">
              {COLORS.map(c => (
                <button
                  key={c}
                  onClick={() => updateSelected({ color: c })}
                  className={`w-5 h-5 rounded-full border cursor-pointer transition-transform ${
                    currentEmitter.color === c ? 'scale-125 border-white shadow' : 'border-black/50 hover:scale-110'
                  }`}
                  style={{
                    backgroundColor:
                      c === 'red' ? '#ff2244'
                      : c === 'dark_red' ? '#aa1122'
                      : c === 'orange' ? '#ff7711'
                      : c === 'yellow' ? '#ffdd22'
                      : c === 'green' ? '#22ee66'
                      : c === 'cyan' ? '#00e5ff'
                      : c === 'blue' ? '#2277ff'
                      : c === 'dark_blue' ? '#1133aa'
                      : c === 'purple' ? '#aa33ff'
                      : c === 'magenta' ? '#ff22aa'
                      : c === 'white' ? '#ffffff'
                      : '#222222',
                  }}
                />
              ))}
            </div>
          </div>

          {/* 核心几何与运动参数滑杆组 */}
          <div className="space-y-2.5 bg-[#120e24] p-2.5 rounded border border-white/10">
            {/* 条数 */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-gray-400">分路条数 (Ways)</span>
                <span className="text-cyan-300 font-bold">{currentEmitter.ways}</span>
              </div>
              <input
                type="range"
                min="1"
                max="48"
                value={currentEmitter.ways}
                onChange={e => updateSelected({ ways: parseInt(e.target.value) })}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            {/* 展开角 */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-gray-400">展开扇面 (Spread Angle)</span>
                <span className="text-cyan-300 font-bold">{currentEmitter.spreadAngle}°</span>
              </div>
              <input
                type="range"
                min="10"
                max="360"
                step="5"
                value={currentEmitter.spreadAngle}
                onChange={e => updateSelected({ spreadAngle: parseInt(e.target.value) })}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            {/* 速度 */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-gray-400">初始速度 (Speed)</span>
                <span className="text-cyan-300 font-bold">{currentEmitter.speed.toFixed(1)} px/f</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="8.0"
                step="0.1"
                value={currentEmitter.speed}
                onChange={e => updateSelected({ speed: parseFloat(e.target.value) })}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            {/* 加速度 */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-gray-400">加速度 (Speed Accel)</span>
                <span className="text-cyan-300 font-bold">{currentEmitter.speedAcc.toFixed(3)}</span>
              </div>
              <input
                type="range"
                min="-0.08"
                max="0.08"
                step="0.005"
                value={currentEmitter.speedAcc}
                onChange={e => updateSelected({ speedAcc: parseFloat(e.target.value) })}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            {/* 角速度 */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-gray-400">旋转角速度 (Angle Velocity)</span>
                <span className="text-cyan-300 font-bold">{currentEmitter.angleVelocity.toFixed(1)}°/f</span>
              </div>
              <input
                type="range"
                min="-15.0"
                max="15.0"
                step="0.2"
                value={currentEmitter.angleVelocity}
                onChange={e => updateSelected({ angleVelocity: parseFloat(e.target.value) })}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            {/* 发射间隔 */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-gray-400">发射频率间隔 (Interval)</span>
                <span className="text-cyan-300 font-bold">{currentEmitter.interval} 帧</span>
              </div>
              <input
                type="range"
                min="1"
                max="90"
                value={currentEmitter.interval}
                onChange={e => updateSelected({ interval: parseInt(e.target.value) })}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            {/* 环数 */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-gray-400 text-[10px]">多重环数 (Rings)</label>
                <input
                  type="number"
                  min="1"
                  max="6"
                  value={currentEmitter.rings || 1}
                  onChange={e => updateSelected({ rings: parseInt(e.target.value) || 1 })}
                  className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-gray-400 text-[10px]">环间隔帧 (Ring Interval)</label>
                <input
                  type="number"
                  min="0"
                  max="30"
                  value={currentEmitter.ringInterval || 0}
                  onChange={e => updateSelected({ ringInterval: parseInt(e.target.value) || 0 })}
                  className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
                />
              </div>
            </div>
          </div>

          {/* 子弹二次变向事件队列 (Bullet Actions) */}
          <div className="space-y-2 bg-[#120e24] p-2.5 rounded border border-white/10">
            <div className="flex justify-between items-center">
              <span className="text-gray-400 font-bold text-[11px]">二次动作队列 (ACTIONS)</span>
              <button
                onClick={handleAddAction}
                className="px-2 py-0.5 bg-white/10 hover:bg-white/20 text-gray-200 rounded text-[10px] flex items-center gap-1 cursor-pointer"
              >
                <Plus size={10} />
                <span>加动作</span>
              </button>
            </div>

            {currentEmitter.actions.length === 0 ? (
              <div className="text-[10px] text-gray-500 italic py-1">无二次动作 (直线匀速飞行)</div>
            ) : (
              currentEmitter.actions.map((act, aIdx) => (
                <div key={aIdx} className="bg-[#1b1535] p-2 rounded border border-white/5 flex items-center gap-2 text-[11px]">
                  <span className="text-gray-400">{act.triggerFrame}f:</span>
                  <select
                    value={act.type}
                    onChange={e => {
                      const updated = [...currentEmitter.actions];
                      updated[aIdx] = { ...act, type: e.target.value as any };
                      updateSelected({ actions: updated });
                    }}
                    className="bg-black/40 border border-white/10 rounded px-1 text-white"
                  >
                    <option value="change_angle">转角</option>
                    <option value="change_speed">变速</option>
                    <option value="aim_player">瞄自机</option>
                    <option value="accelerate">变加速度</option>
                    <option value="color_transform">变色</option>
                  </select>
                  <input
                    type="number"
                    value={act.value}
                    onChange={e => {
                      const updated = [...currentEmitter.actions];
                      updated[aIdx] = { ...act, value: parseFloat(e.target.value) || 0 };
                      updateSelected({ actions: updated });
                    }}
                    className="w-14 bg-black/40 border border-white/10 rounded px-1 text-white"
                  />
                  <button
                    onClick={() => handleDeleteAction(aIdx)}
                    className="text-gray-400 hover:text-rose-400 ml-auto cursor-pointer"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
