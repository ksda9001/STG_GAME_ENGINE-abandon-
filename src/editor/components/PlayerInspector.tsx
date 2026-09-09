import React from 'react';
import { PlayerConfig, PlayerWeaponConfig, PlayerBarrelConfig } from '../../schema/types';
import { Plus, Trash2, Image, Upload } from 'lucide-react';

interface PlayerInspectorProps {
  player: PlayerConfig;
  onChange: (updatedPlayer: PlayerConfig) => void;
}

export const PlayerInspector: React.FC<PlayerInspectorProps> = ({ player, onChange }) => {
  const updatePlayer = (updates: Partial<PlayerConfig>) => {
    onChange({ ...player, ...updates });
  };

  const primaryWeapon = player.weapons[0] || {
    id: 'w1',
    name: '主炮',
    fireRate: 4,
    bulletSpeed: 14,
    bulletDamage: 15,
    maxBullets: 60,
    barrels: [],
  };

  const updateWeapon = (updates: Partial<PlayerWeaponConfig>) => {
    const updatedWeapons = [...player.weapons];
    updatedWeapons[0] = { ...primaryWeapon, ...updates };
    updatePlayer({ weapons: updatedWeapons });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const dataUrl = ev.target?.result as string;
      if (dataUrl) {
        updatePlayer({
          spriteUrl: dataUrl,
          spriteWidth: player.spriteWidth || 32,
          spriteHeight: player.spriteHeight || 48,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleClearSprite = () => {
    updatePlayer({ spriteUrl: undefined });
  };

  const handleAddBarrel = () => {
    const newBarrel: PlayerBarrelConfig = {
      offsetX: 0,
      offsetY: -10,
      angle: 270,
      focusOffsetX: 0,
      focusAngle: 270,
    };
    updateWeapon({
      barrels: [...primaryWeapon.barrels, newBarrel],
    });
  };

  const handleDeleteBarrel = (idx: number) => {
    const nextBarrels = primaryWeapon.barrels.filter((_, i) => i !== idx);
    updateWeapon({ barrels: nextBarrels });
  };

  const updateBarrel = (idx: number, updates: Partial<PlayerBarrelConfig>) => {
    const nextBarrels = [...primaryWeapon.barrels];
    nextBarrels[idx] = { ...nextBarrels[idx], ...updates };
    updateWeapon({ barrels: nextBarrels });
  };

  return (
    <div className="space-y-4 text-xs font-mono select-none">
      <div className="text-xs font-bold text-cyan-400 border-b border-white/10 pb-2">
        自机立绘、判定与机体配置 (PLAYER CONFIG)
      </div>

      {/* 1. 自机立绘贴图设置 */}
      <div className="bg-[#120e24] p-3 rounded border border-white/10 space-y-3">
        <span className="text-gray-300 font-bold text-[11px] flex items-center gap-1.5">
          <Image size={13} className="text-cyan-400" />
          <span>自机机体立绘 (Sprite Asset)</span>
        </span>

        {player.spriteUrl ? (
          <div className="flex items-center gap-3 bg-black/40 p-2.5 rounded border border-white/10">
            <img
              src={player.spriteUrl}
              alt="Player Sprite"
              className="w-12 h-14 object-contain rounded bg-white/5 border border-white/10"
            />
            <div className="flex-1 space-y-1">
              <div className="text-[11px] text-cyan-300 font-bold truncate">已加载机体立绘</div>
              <button
                onClick={handleClearSprite}
                className="px-2 py-1 bg-rose-900/60 hover:bg-rose-800 text-rose-200 rounded text-[10px] flex items-center gap-1 cursor-pointer"
              >
                <Trash2 size={11} />
                <span>移除立绘 (使用默认飞船)</span>
              </button>
            </div>
          </div>
        ) : (
          <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-white/20 rounded-lg hover:border-cyan-400/60 bg-black/20 cursor-pointer transition-all">
            <Upload size={20} className="text-gray-400 mb-1" />
            <span className="text-[11px] text-gray-300">点击上传自机角色立绘图片</span>
            <span className="text-[10px] text-gray-500 mt-0.5">支持 PNG、WebP、JPG (透明背景最佳)</span>
            <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
          </label>
        )}

        {/* 立绘显示尺寸调节 */}
        {player.spriteUrl && (
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div className="space-y-1">
              <div className="flex justify-between text-[10px]">
                <span className="text-gray-400">显示宽度 (px)</span>
                <span className="text-cyan-300 font-bold">{player.spriteWidth || 32}</span>
              </div>
              <input
                type="range"
                min="16"
                max="128"
                value={player.spriteWidth || 32}
                onChange={e => updatePlayer({ spriteWidth: parseInt(e.target.value) })}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[10px]">
                <span className="text-gray-400">显示高度 (px)</span>
                <span className="text-cyan-300 font-bold">{player.spriteHeight || 48}</span>
              </div>
              <input
                type="range"
                min="16"
                max="128"
                value={player.spriteHeight || 48}
                onChange={e => updatePlayer({ spriteHeight: parseInt(e.target.value) })}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>
          </div>
        )}
      </div>

      {/* 2. 移速与核心判定 */}
      <div className="bg-[#120e24] p-3 rounded border border-white/10 space-y-3">
        <span className="text-gray-300 font-bold text-[11px]">移动速度与中弹判定</span>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-gray-400 text-[10px]">普通移速 (px/f)</label>
            <input
              type="number"
              step="0.1"
              value={player.normalSpeed}
              onChange={e => updatePlayer({ normalSpeed: parseFloat(e.target.value) || 4.5 })}
              className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
            />
          </div>
          <div className="space-y-1">
            <label className="text-gray-400 text-[10px]">Focus 低速 (px/f)</label>
            <input
              type="number"
              step="0.1"
              value={player.focusSpeed}
              onChange={e => updatePlayer({ focusSpeed: parseFloat(e.target.value) || 2.0 })}
              className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-gray-400 text-[10px]">中弹核心半径 (px)</label>
            <input
              type="number"
              step="0.5"
              value={player.hitRadius}
              onChange={e => updatePlayer({ hitRadius: parseFloat(e.target.value) || 2.5 })}
              className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
            />
          </div>
          <div className="space-y-1">
            <label className="text-gray-400 text-[10px]">判定点高亮指示色</label>
            <input
              type="color"
              value={player.hitboxIndicatorColor || '#ff0000'}
              onChange={e => updatePlayer({ hitboxIndicatorColor: e.target.value })}
              className="w-full h-7 rounded border border-white/15 bg-transparent cursor-pointer"
            />
          </div>
        </div>

        {/* 判定圈常态显示 */}
        <label className="flex items-center gap-2 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={player.showHitbox ?? false}
            onChange={e => updatePlayer({ showHitbox: e.target.checked })}
            className="accent-cyan-400 cursor-pointer"
          />
          <span className="text-gray-300 text-[11px]">常态显示判定点 (无需按 Shift Focus)</span>
        </label>

        {/* 擦弹机制 */}
        <div className="pt-2 border-t border-white/5 space-y-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={player.grazeEnabled}
              onChange={e => updatePlayer({ grazeEnabled: e.target.checked })}
              className="accent-cyan-400 cursor-pointer"
            />
            <span className="text-gray-300 font-semibold">启用擦弹机制 (Graze)</span>
          </label>

          {player.grazeEnabled && (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-gray-400 text-[10px]">擦弹半径 (px)</label>
                <input
                  type="number"
                  value={player.grazeRadius}
                  onChange={e => updatePlayer({ grazeRadius: parseFloat(e.target.value) || 20 })}
                  className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-gray-400 text-[10px]">每次擦弹得分</label>
                <input
                  type="number"
                  value={player.grazeScore}
                  onChange={e => updatePlayer({ grazeScore: parseInt(e.target.value) || 50 })}
                  className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3. 生存与资源机制 */}
      <div className="bg-[#120e24] p-3 rounded border border-white/10 space-y-2.5">
        <span className="text-gray-300 font-bold text-[11px]">资源与生存机制</span>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-gray-400 text-[10px]">初始残机数 (Lives)</label>
            <input
              type="number"
              min="0"
              max="9"
              value={player.initialLives}
              onChange={e => updatePlayer({ initialLives: parseInt(e.target.value) || 3 })}
              className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
            />
          </div>
          <div className="space-y-1">
            <label className="text-gray-400 text-[10px]">初始 Bomb 数量</label>
            <input
              type="number"
              min="0"
              max="9"
              value={player.initialBombs}
              onChange={e => updatePlayer({ initialBombs: parseInt(e.target.value) || 3 })}
              className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
            />
          </div>
        </div>

        {/* 决死机制 */}
        <div className="pt-2 border-t border-white/5 space-y-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={player.deathbombEnabled}
              onChange={e => updatePlayer({ deathbombEnabled: e.target.checked })}
              className="accent-cyan-400 cursor-pointer"
            />
            <span className="text-gray-300 font-semibold">启用决死窗口 (Deathbomb)</span>
          </label>

          {player.deathbombEnabled && (
            <div className="space-y-1">
              <label className="text-gray-400 text-[10px]">决死缓冲帧数 (建议 8~10 帧)</label>
              <input
                type="number"
                min="1"
                max="30"
                value={player.deathbombFrames}
                onChange={e => updatePlayer({ deathbombFrames: parseInt(e.target.value) || 9 })}
                className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
              />
            </div>
          )}
        </div>
      </div>

      {/* 4. 自机武器弹道配置 */}
      <div className="bg-[#120e24] p-3 rounded border border-white/10 space-y-2.5">
        <div className="flex justify-between items-center">
          <span className="text-gray-300 font-bold text-[11px]">自机武器弹道 (BARRELS)</span>
          <button
            onClick={handleAddBarrel}
            className="px-2 py-0.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded text-[10px] flex items-center gap-1 cursor-pointer"
          >
            <Plus size={11} />
            <span>加枪口</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className="text-gray-400 text-[10px]">射击间隔 (帧)</label>
            <input
              type="number"
              min="1"
              max="20"
              value={primaryWeapon.fireRate}
              onChange={e => updateWeapon({ fireRate: parseInt(e.target.value) || 4 })}
              className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
            />
          </div>
          <div className="space-y-1">
            <label className="text-gray-400 text-[10px]">子弹初速</label>
            <input
              type="number"
              value={primaryWeapon.bulletSpeed}
              onChange={e => updateWeapon({ bulletSpeed: parseFloat(e.target.value) || 14 })}
              className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
            />
          </div>
        </div>

        {/* 枪口列表 */}
        <div className="space-y-1.5">
          {primaryWeapon.barrels.map((barrel, bIdx) => (
            <div key={bIdx} className="bg-[#1b1535] p-2 rounded border border-white/5 flex items-center gap-2 text-[11px]">
              <span className="text-gray-400">#{bIdx + 1}</span>
              <div className="flex gap-1 items-center">
                <span className="text-gray-500 text-[10px]">X:</span>
                <input
                  type="number"
                  value={barrel.offsetX}
                  onChange={e => updateBarrel(bIdx, { offsetX: parseFloat(e.target.value) || 0 })}
                  className="w-12 bg-black/40 border border-white/10 rounded px-1 text-white"
                />
              </div>
              <div className="flex gap-1 items-center">
                <span className="text-gray-500 text-[10px]">角:</span>
                <input
                  type="number"
                  value={barrel.angle}
                  onChange={e => updateBarrel(bIdx, { angle: parseFloat(e.target.value) || 270 })}
                  className="w-12 bg-black/40 border border-white/10 rounded px-1 text-white"
                />
              </div>
              <button
                onClick={() => handleDeleteBarrel(bIdx)}
                className="text-gray-400 hover:text-rose-400 ml-auto cursor-pointer"
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
