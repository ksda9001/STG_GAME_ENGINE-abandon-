import React from 'react';
import { BossConfig } from '../../schema/types';
import { Image, Upload, Trash2, Eye } from 'lucide-react';

interface BossInspectorProps {
  boss: BossConfig;
  onChange: (updatedBoss: BossConfig) => void;
}

export const BossInspector: React.FC<BossInspectorProps> = ({ boss, onChange }) => {
  const movement = boss.movement;

  const updateBoss = (updates: Partial<BossConfig>) => {
    onChange({ ...boss, ...updates });
  };

  const updateMovement = (updates: Partial<BossConfig['movement']>) => {
    onChange({
      ...boss,
      movement: { ...movement, ...updates },
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const dataUrl = ev.target?.result as string;
      if (dataUrl) {
        updateBoss({
          spriteUrl: dataUrl,
          spriteWidth: boss.spriteWidth || 64,
          spriteHeight: boss.spriteHeight || 64,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleClearSprite = () => {
    updateBoss({ spriteUrl: undefined });
  };

  return (
    <div className="space-y-4 text-xs font-mono select-none">
      <div className="text-xs font-bold text-cyan-400 border-b border-white/10 pb-2">
        BOSS 立绘、判定与行为 (BOSS CONFIG)
      </div>

      {/* 1. Boss 立绘贴图管理 */}
      <div className="bg-[#120e24] p-3 rounded border border-white/10 space-y-3">
        <span className="text-gray-300 font-bold text-[11px] flex items-center gap-1.5">
          <Image size={13} className="text-cyan-400" />
          <span>Boss 立绘贴图 (Sprite Asset)</span>
        </span>

        {boss.spriteUrl ? (
          <div className="flex items-center gap-3 bg-black/40 p-2.5 rounded border border-white/10">
            <img
              src={boss.spriteUrl}
              alt="Boss Sprite"
              className="w-16 h-16 object-contain rounded bg-white/5 border border-white/10"
            />
            <div className="flex-1 space-y-1">
              <div className="text-[11px] text-cyan-300 font-bold truncate">已加载自定义立绘</div>
              <button
                onClick={handleClearSprite}
                className="px-2 py-1 bg-rose-900/60 hover:bg-rose-800 text-rose-200 rounded text-[10px] flex items-center gap-1 cursor-pointer"
              >
                <Trash2 size={11} />
                <span>移除立绘 (使用默认占位)</span>
              </button>
            </div>
          </div>
        ) : (
          <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-white/20 rounded-lg hover:border-cyan-400/60 bg-black/20 cursor-pointer transition-all">
            <Upload size={20} className="text-gray-400 mb-1" />
            <span className="text-[11px] text-gray-300">点击上传 Boss 立绘图片</span>
            <span className="text-[10px] text-gray-500 mt-0.5">支持 PNG、WebP、JPG (透明背景最佳)</span>
            <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
          </label>
        )}

        {/* 立绘显示尺寸调节 */}
        {boss.spriteUrl && (
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div className="space-y-1">
              <div className="flex justify-between text-[10px]">
                <span className="text-gray-400">显示宽度 (px)</span>
                <span className="text-cyan-300 font-bold">{boss.spriteWidth || 64}</span>
              </div>
              <input
                type="range"
                min="24"
                max="256"
                value={boss.spriteWidth || 64}
                onChange={e => updateBoss({ spriteWidth: parseInt(e.target.value) })}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[10px]">
                <span className="text-gray-400">显示高度 (px)</span>
                <span className="text-cyan-300 font-bold">{boss.spriteHeight || 64}</span>
              </div>
              <input
                type="range"
                min="24"
                max="256"
                value={boss.spriteHeight || 64}
                onChange={e => updateBoss({ spriteHeight: parseInt(e.target.value) })}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* 无立绘时的占位颜色 */}
        {!boss.spriteUrl && (
          <div className="flex items-center justify-between pt-1">
            <span className="text-gray-400 text-[10px]">几何占位核心色彩:</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={boss.defaultColor || '#aa33ff'}
                onChange={e => updateBoss({ defaultColor: e.target.value })}
                className="w-7 h-7 rounded border border-white/20 bg-transparent cursor-pointer"
              />
              <span className="text-gray-300 text-[10px]">{boss.defaultColor}</span>
            </div>
          </div>
        )}
      </div>

      {/* 2. 受击判定 Hitbox 设置 */}
      <div className="bg-[#120e24] p-3 rounded border border-white/10 space-y-3">
        <span className="text-gray-300 font-bold text-[11px] flex items-center gap-1.5">
          <Eye size={13} className="text-rose-400" />
          <span>受击判定体 (Hitbox Settings)</span>
        </span>

        <div className="space-y-1">
          <div className="flex justify-between text-[10px]">
            <span className="text-gray-400">受击碰撞半径 (Hit Radius)</span>
            <span className="text-rose-300 font-bold">{boss.hitRadius} px</span>
          </div>
          <input
            type="range"
            min="10"
            max="80"
            value={boss.hitRadius}
            onChange={e => updateBoss({ hitRadius: parseInt(e.target.value) || 28 })}
            className="w-full accent-rose-500 cursor-pointer"
          />
        </div>

        <div className="flex justify-between items-center pt-1 border-t border-white/5">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={boss.showHitbox ?? true}
              onChange={e => updateBoss({ showHitbox: e.target.checked })}
              className="accent-rose-500 cursor-pointer"
            />
            <span className="text-gray-300 text-[11px]">常态显示受击辅助线框</span>
          </label>

          <div className="flex items-center gap-1.5">
            <span className="text-gray-400 text-[10px]">线框色:</span>
            <input
              type="color"
              value={boss.hitboxColor || '#ff2255'}
              onChange={e => updateBoss({ hitboxColor: e.target.value })}
              className="w-6 h-6 rounded border border-white/20 bg-transparent cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* 3. 移动模式巡航配置 */}
      <div className="space-y-3 bg-[#120e24] p-3 rounded border border-white/10">
        <div className="space-y-1">
          <label className="text-gray-400 font-semibold">移动巡航模式 (Movement Type)</label>
          <select
            value={movement.type}
            onChange={e => updateMovement({ type: e.target.value as any })}
            className="w-full bg-[#1b1535] border border-white/15 rounded px-2.5 py-1.5 text-white focus:outline-none"
          >
            <option value="hover">正弦余弦平滑飘浮 (Hover)</option>
            <option value="tracking">水平追踪自机 (Tracking)</option>
            <option value="stationary">原地静止固定 (Stationary)</option>
          </select>
        </div>

        {movement.type === 'hover' && (
          <div className="space-y-2.5 pt-2 border-t border-white/5">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-gray-400 text-[10px]">X 振幅 (像素)</label>
                <input
                  type="number"
                  value={movement.hoverAmplitudeX ?? 80}
                  onChange={e => updateMovement({ hoverAmplitudeX: parseFloat(e.target.value) || 0 })}
                  className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-gray-400 text-[10px]">Y 振幅 (像素)</label>
                <input
                  type="number"
                  value={movement.hoverAmplitudeY ?? 16}
                  onChange={e => updateMovement({ hoverAmplitudeY: parseFloat(e.target.value) || 0 })}
                  className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-gray-400 text-[10px]">X 速度系数</label>
                <input
                  type="number"
                  step="0.005"
                  value={movement.hoverSpeedX ?? 0.02}
                  onChange={e => updateMovement({ hoverSpeedX: parseFloat(e.target.value) || 0.02 })}
                  className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-gray-400 text-[10px]">Y 速度系数</label>
                <input
                  type="number"
                  step="0.005"
                  value={movement.hoverSpeedY ?? 0.03}
                  onChange={e => updateMovement({ hoverSpeedY: parseFloat(e.target.value) || 0.03 })}
                  className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
                />
              </div>
            </div>
          </div>
        )}

        {movement.type === 'tracking' && (
          <div className="space-y-2 pt-2 border-t border-white/5">
            <div className="space-y-1">
              <label className="text-gray-400 text-[10px]">自机追踪平滑系数 (0.01~0.1)</label>
              <input
                type="number"
                step="0.005"
                value={movement.trackingSpeed ?? 0.02}
                onChange={e => updateMovement({ trackingSpeed: parseFloat(e.target.value) || 0.02 })}
                className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
