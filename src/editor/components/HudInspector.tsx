import React from 'react';
import { HudConfig } from '../../schema/types';
import { Type, Palette, Layout } from 'lucide-react';

interface HudInspectorProps {
  hud: HudConfig;
  onChange: (updatedHud: HudConfig) => void;
}

export const HudInspector: React.FC<HudInspectorProps> = ({ hud, onChange }) => {
  const updateHud = (updates: Partial<HudConfig>) => {
    onChange({ ...hud, ...updates });
  };

  const TOGGLES: { key: keyof HudConfig; label: string }[] = [
    { key: 'showBossHealth', label: '显示 Boss 血条' },
    { key: 'showPhaseName', label: '显示当前阶段名称' },
    { key: 'showPhaseTimer', label: '显示阶段倒计时' },
    { key: 'showScore', label: '显示玩家当前得分' },
    { key: 'showHiScore', label: '显示历史最高分' },
    { key: 'showLives', label: '显示残机数' },
    { key: 'showBombs', label: '显示 Bomb 数量' },
    { key: 'showGraze', label: '显示擦弹计数' },
    { key: 'showFps', label: '显示 FPS 帧率' },
    { key: 'showBulletCount', label: '显示同屏弹幕计数' },
  ];

  return (
    <div className="space-y-4 text-xs font-mono select-none">
      <div className="text-xs font-bold text-cyan-400 border-b border-white/10 pb-2">
        HUD 样式、字体与显示 (HUD STYLING)
      </div>

      {/* 1. 字体风格与面板主题 */}
      <div className="bg-[#120e24] p-3 rounded border border-white/10 space-y-3">
        <span className="text-gray-300 font-bold text-[11px] flex items-center gap-1.5">
          <Type size={13} className="text-cyan-400" />
          <span>字体与排版风格 (Typography)</span>
        </span>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-gray-400 text-[10px]">文字字体风格</label>
            <select
              value={hud.fontFamily || 'mono'}
              onChange={e => updateHud({ fontFamily: e.target.value as any })}
              className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
            >
              <option value="mono">科技等宽 (Monospace)</option>
              <option value="pixel">复古像素 (Retro Pixel)</option>
              <option value="sans">现代无衬线 (Clean Sans)</option>
              <option value="serif">东方古典衬线 (Serif)</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-gray-400 text-[10px]">面板视觉主题</label>
            <select
              value={hud.themeStyle || 'modern_glass'}
              onChange={e => updateHud({ themeStyle: e.target.value as any })}
              className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
            >
              <option value="modern_glass">现代毛玻璃 (Glassmorphism)</option>
              <option value="retro_arcade">街机复古纯黑 (Retro Arcade)</option>
              <option value="minimal">极简浮空无框 (Minimal)</option>
              <option value="solid_dark">深邃实色 (Solid Dark)</option>
            </select>
          </div>
        </div>
      </div>

      {/* 2. 色彩与透明度自定义 */}
      <div className="bg-[#120e24] p-3 rounded border border-white/10 space-y-3">
        <span className="text-gray-300 font-bold text-[11px] flex items-center gap-1.5">
          <Palette size={13} className="text-purple-400" />
          <span>色彩与透明度调配</span>
        </span>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-gray-400 text-[10px]">HUD 底色</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={hud.backgroundColor || '#0c0a17'}
                onChange={e => updateHud({ backgroundColor: e.target.value })}
                className="w-7 h-7 rounded border border-white/20 bg-transparent cursor-pointer"
              />
              <span className="text-gray-300 text-[10px]">{hud.backgroundColor}</span>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-gray-400 text-[10px]">主文字颜色</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={hud.textColor || '#dcd7ec'}
                onChange={e => updateHud({ textColor: e.target.value })}
                className="w-7 h-7 rounded border border-white/20 bg-transparent cursor-pointer"
              />
              <span className="text-gray-300 text-[10px]">{hud.textColor}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-gray-400 text-[10px]">高亮强调色 (Accent)</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={hud.accentColor || '#00e5ff'}
                onChange={e => updateHud({ accentColor: e.target.value })}
                className="w-7 h-7 rounded border border-white/20 bg-transparent cursor-pointer"
              />
              <span className="text-gray-300 text-[10px]">{hud.accentColor}</span>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[10px]">
              <span className="text-gray-400">底色不透明度</span>
              <span className="text-cyan-300 font-bold">
                {Math.round((hud.backgroundOpacity !== undefined ? hud.backgroundOpacity : 0.7) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={hud.backgroundOpacity !== undefined ? hud.backgroundOpacity : 0.7}
              onChange={e => updateHud({ backgroundOpacity: parseFloat(e.target.value) })}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>
        </div>

        {/* Boss 血槽渐变色定制 */}
        <div className="pt-2 border-t border-white/5 space-y-1.5">
          <label className="text-gray-400 text-[10px]">Boss 血槽渐变色 (起始色 ~ 结束色)</label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={hud.barColorStart || '#ff2255'}
              onChange={e => updateHud({ barColorStart: e.target.value })}
              className="w-7 h-7 rounded border border-white/20 bg-transparent cursor-pointer"
              title="血槽起始色"
            />
            <div
              className="flex-1 h-3 rounded border border-white/20"
              style={{
                background: `linear-gradient(to right, ${hud.barColorStart || '#ff2255'}, ${hud.barColorEnd || '#ffbb00'})`,
              }}
            />
            <input
              type="color"
              value={hud.barColorEnd || '#ffbb00'}
              onChange={e => updateHud({ barColorEnd: e.target.value })}
              className="w-7 h-7 rounded border border-white/20 bg-transparent cursor-pointer"
              title="血槽结束色"
            />
          </div>
        </div>
      </div>

      {/* 3. 显示项勾选 */}
      <div className="bg-[#120e24] p-3 rounded border border-white/10 space-y-2">
        <span className="text-gray-300 font-bold text-[11px] flex items-center gap-1.5">
          <Layout size={13} className="text-emerald-400" />
          <span>可见面板元素开关</span>
        </span>
        <div className="grid grid-cols-1 gap-2 pt-1">
          {TOGGLES.map(t => (
            <label key={t.key} className="flex items-center gap-2 cursor-pointer text-gray-300">
              <input
                type="checkbox"
                checked={Boolean(hud[t.key])}
                onChange={e => updateHud({ [t.key]: e.target.checked } as any)}
                className="accent-cyan-400 cursor-pointer"
              />
              <span>{t.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* 4. 残机与 Bomb 图标自定义 */}
      <div className="bg-[#120e24] p-3 rounded border border-white/10 space-y-3">
        <span className="text-gray-300 font-bold text-[11px]">自定义图标与徽章</span>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-gray-400 text-[10px]">残机图标 (Life Icon)</label>
            <input
              type="text"
              value={hud.lifeIcon}
              onChange={e => updateHud({ lifeIcon: e.target.value || '★' })}
              className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white text-center font-bold"
            />
          </div>
          <div className="space-y-1">
            <label className="text-gray-400 text-[10px]">Bomb 图标 (Bomb Icon)</label>
            <input
              type="text"
              value={hud.bombIcon}
              onChange={e => updateHud({ bombIcon: e.target.value || '☆' })}
              className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white text-center font-bold"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
