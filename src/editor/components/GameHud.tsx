import React from 'react';
import { GameEngineStats } from '../../runtime/GameEngine';
import { HudConfig } from '../../schema/types';

interface GameHudProps {
  stats: GameEngineStats;
  hud: HudConfig;
}

export const GameHud: React.FC<GameHudProps> = ({ stats, hud }) => {
  const hpPercent = Math.max(0, Math.min(100, (stats.bossHp / (stats.bossMaxHp || 1)) * 100));

  // 字体类映射
  const fontClass =
    hud.fontFamily === 'pixel'
      ? 'font-mono tracking-tighter'
      : hud.fontFamily === 'sans'
      ? 'font-sans'
      : hud.fontFamily === 'serif'
      ? 'font-serif'
      : 'font-mono';

  // 主题与面板样式生成
  const opacity = hud.backgroundOpacity !== undefined ? hud.backgroundOpacity : 0.7;
  const hexToRgba = (hex: string, alpha: number) => {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16) || 0;
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  const panelBg =
    hud.themeStyle === 'minimal'
      ? 'transparent'
      : hexToRgba(hud.backgroundColor || '#0c0a17', opacity);

  const panelBorder =
    hud.themeStyle === 'minimal'
      ? 'transparent'
      : hud.themeStyle === 'retro_arcade'
      ? '#ffffff'
      : hud.borderColor || 'rgba(255, 255, 255, 0.15)';

  const blurClass = hud.themeStyle === 'modern_glass' ? 'backdrop-blur-md' : '';

  const barGradient = `linear-gradient(to right, ${hud.barColorStart || '#ff2255'}, ${hud.barColorEnd || '#ffbb00'})`;

  return (
    <div
      className={`absolute inset-0 pointer-events-none flex flex-col justify-between p-3 select-none text-xs ${fontClass}`}
      style={{ color: hud.textColor || '#dcd7ec' }}
    >
      {/* 顶部: Boss 血条与当前阶段名 */}
      {hud.showBossHealth && (
        <div
          className={`w-full p-2 rounded shadow-lg flex flex-col gap-1.5 transition-all ${blurClass}`}
          style={{
            backgroundColor: panelBg,
            borderColor: panelBorder,
            borderWidth: hud.themeStyle === 'minimal' ? 0 : 1,
          }}
        >
          <div className="flex justify-between items-center text-[11px]">
            <span
              className="font-bold tracking-wider truncate max-w-[200px]"
              style={{ color: hud.accentColor || '#00e5ff' }}
            >
              {hud.showPhaseName ? stats.currentPhaseName : 'BOSS BATTLE'}
            </span>
            {hud.showPhaseTimer && (
              <span
                className={`font-bold px-1.5 py-0.5 rounded ${
                  stats.phaseTimerSeconds <= 10
                    ? 'bg-red-900/80 text-red-200 animate-pulse'
                    : 'bg-white/10 text-white'
                }`}
              >
                {stats.phaseTimerSeconds}s
              </span>
            )}
          </div>

          {/* 血槽条 */}
          <div className="w-full h-2 bg-black/80 rounded overflow-hidden border border-white/15">
            <div
              className="h-full transition-all duration-75"
              style={{
                width: `${hpPercent}%`,
                background: barGradient,
              }}
            />
          </div>
        </div>
      )}

      {/* 侧边数值面板 */}
      <div className="flex justify-between items-end mt-auto">
        <div
          className={`p-2.5 rounded flex flex-col gap-1 text-[11px] min-w-[130px] shadow-lg transition-all ${blurClass}`}
          style={{
            backgroundColor: panelBg,
            borderColor: panelBorder,
            borderWidth: hud.themeStyle === 'minimal' ? 0 : 1,
          }}
        >
          {hud.showScore && (
            <div className="flex justify-between">
              <span className="opacity-70">Score</span>
              <span className="font-bold tracking-wider" style={{ color: hud.textColor || '#fff' }}>
                {stats.score.toLocaleString()}
              </span>
            </div>
          )}

          {hud.showLives && (
            <div className="flex justify-between items-center">
              <span className="opacity-70">Lives</span>
              <span className="text-red-400 font-bold tracking-widest text-sm">
                {Array.from({ length: Math.max(0, stats.lives) }).map((_, i) => (
                  <span key={i}>{hud.lifeIcon}</span>
                ))}
              </span>
            </div>
          )}

          {hud.showBombs && (
            <div className="flex justify-between items-center">
              <span className="opacity-70">Bombs</span>
              <span className="text-emerald-400 font-bold tracking-widest text-sm">
                {Array.from({ length: Math.max(0, stats.bombs) }).map((_, i) => (
                  <span key={i}>{hud.bombIcon}</span>
                ))}
              </span>
            </div>
          )}

          {hud.showGraze && (
            <div className="flex justify-between">
              <span className="opacity-70">Graze</span>
              <span className="font-bold" style={{ color: hud.accentColor || '#00e5ff' }}>
                {stats.graze}
              </span>
            </div>
          )}

          {/* 自定义计量槽 */}
          {hud.showCustomGauges &&
            Object.entries(stats.customGauges).map(([id, val]) => (
              <div key={id} className="flex justify-between text-[10px]">
                <span className="opacity-70 truncate max-w-[60px]">{id}</span>
                <span className="text-amber-300 font-bold">{val.toFixed(0)}</span>
              </div>
            ))}
        </div>

        {/* 性能与统计 (FPS / 弹幕数) */}
        <div
          className={`px-2 py-1.5 rounded flex gap-3 text-[10px] shadow-lg ${blurClass}`}
          style={{
            backgroundColor: panelBg,
            borderColor: panelBorder,
            borderWidth: hud.themeStyle === 'minimal' ? 0 : 1,
            color: hud.textColor || '#aaa',
          }}
        >
          {hud.showFps && (
            <div>
              FPS:{' '}
              <span
                className={stats.fps >= 55 ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}
              >
                {stats.fps}
              </span>
            </div>
          )}
          {hud.showBulletCount && (
            <div>
              Bullets:{' '}
              <span className="font-bold" style={{ color: hud.accentColor || '#00e5ff' }}>
                {stats.bulletCount}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
