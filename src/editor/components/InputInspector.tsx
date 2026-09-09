import React from 'react';
import { InputConfig } from '../../schema/types';

interface InputInspectorProps {
  input: InputConfig;
  onChange: (updatedInput: InputConfig) => void;
}

export const InputInspector: React.FC<InputInspectorProps> = ({ input, onChange }) => {
  const updateInput = (updates: Partial<InputConfig>) => {
    onChange({ ...input, ...updates });
  };

  return (
    <div className="space-y-4 text-xs font-mono select-none">
      <div className="text-xs font-bold text-cyan-400 border-b border-white/10 pb-2">
        输入与触屏控制 (INPUT & TOUCH CONFIG)
      </div>

      {/* 虚拟控制器显隐控制 */}
      <div className="bg-[#120e24] p-3 rounded border border-white/10 space-y-2">
        <span className="text-gray-300 font-bold text-[11px]">视口触屏控制器显隐</span>
        <label className="flex items-center gap-2 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={input.showVirtualControls ?? false}
            onChange={e => updateInput({ showVirtualControls: e.target.checked })}
            className="accent-cyan-400 cursor-pointer"
          />
          <span className="text-gray-200">在视口画面直接显示虚拟摇杆与动作按钮</span>
        </label>
        <span className="text-[10px] text-gray-500 block">
          默认隐藏避免遮挡画面。可在桌面预览时通过视口下方快捷键或在此处随时开启。
        </span>
      </div>

      {/* 射击开火模式 */}
      <div className="bg-[#120e24] p-3 rounded border border-white/10 space-y-2">
        <span className="text-gray-300 font-bold text-[11px]">射击开火模式</span>
        <select
          value={input.fireMode}
          onChange={e => updateInput({ fireMode: e.target.value as any })}
          className="w-full bg-[#1b1535] border border-white/15 rounded px-2.5 py-1.5 text-white focus:outline-none"
        >
          <option value="auto">自动开火 (Auto-Fire - 手机端解放双手)</option>
          <option value="manual">手动开火 (Manual - 键盘/按键控制)</option>
        </select>
      </div>

      {/* 触屏操作模式 */}
      <div className="bg-[#120e24] p-3 rounded border border-white/10 space-y-2.5">
        <span className="text-gray-300 font-bold text-[11px]">移动端触控模式</span>
        <select
          value={input.touchMode}
          onChange={e => updateInput({ touchMode: e.target.value as any })}
          className="w-full bg-[#1b1535] border border-white/15 rounded px-2.5 py-1.5 text-white focus:outline-none"
        >
          <option value="hybrid">双模混合 (全屏相对滑动 + 左下摇杆并存)</option>
          <option value="relative_drag">纯指尖相对滑动 (盲操跟手微避)</option>
          <option value="virtual_joystick">纯虚拟摇杆 (固定圆盘)</option>
        </select>

        <div className="space-y-1 pt-1">
          <div className="flex justify-between text-[10px]">
            <span className="text-gray-400">滑动灵敏度</span>
            <span className="text-cyan-300 font-bold">{input.touchSensitivity.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min="0.5"
            max="2.5"
            step="0.1"
            value={input.touchSensitivity}
            onChange={e => updateInput({ touchSensitivity: parseFloat(e.target.value) })}
            className="w-full accent-cyan-400 cursor-pointer"
          />
        </div>
      </div>

      {/* 桌面键盘按键映射说明 */}
      <div className="bg-[#120e24] p-3 rounded border border-white/10 space-y-2">
        <span className="text-gray-300 font-bold text-[11px]">桌面键盘按键映射</span>
        <div className="grid grid-cols-2 gap-2 text-[10px] text-gray-300">
          <div>移动: <span className="text-cyan-300 font-bold">方向键 / WASD</span></div>
          <div>射击: <span className="text-cyan-300 font-bold">Z / 空格</span></div>
          <div>特殊Bomb: <span className="text-emerald-300 font-bold">X</span></div>
          <div>低速Focus: <span className="text-rose-300 font-bold">Shift</span></div>
          <div>暂停: <span className="text-amber-300 font-bold">ESC / P</span></div>
        </div>
      </div>
    </div>
  );
};
