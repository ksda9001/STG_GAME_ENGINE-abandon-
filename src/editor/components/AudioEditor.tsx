import React from 'react';
import { AudioConfig, SfxEvent, SfxSlotConfig } from '../../schema/types';
import { Volume2, VolumeX, Music } from 'lucide-react';

interface AudioEditorProps {
  audio: AudioConfig;
  onChange: (updatedAudio: AudioConfig) => void;
}

const ALL_SFX_EVENTS: { id: SfxEvent; label: string }[] = [
  { id: 'player_shoot', label: '自机射击 (Player Shoot)' },
  { id: 'graze', label: '擦弹音效 (Graze)' },
  { id: 'player_bomb', label: '释放 Bomb (Bomb)' },
  { id: 'player_death', label: '自机中弹击坠 (Player Death)' },
  { id: 'phase_start', label: '阶段开始警报 (Phase Start)' },
  { id: 'enemy_hit', label: '击中敌机 (Enemy Hit)' },
  { id: 'enemy_destroy', label: '敌方阶段击破 (Enemy Destroy)' },
];

export const AudioEditor: React.FC<AudioEditorProps> = ({ audio, onChange }) => {
  const updateAudio = (updates: Partial<AudioConfig>) => {
    onChange({ ...audio, ...updates });
  };

  const updateSlot = (event: SfxEvent, updates: Partial<SfxSlotConfig>) => {
    const slots = [...audio.sfxSlots];
    const idx = slots.findIndex(s => s.event === event);
    if (idx !== -1) {
      slots[idx] = { ...slots[idx], ...updates };
    } else {
      slots.push({ event, source: 'procedural_synth', ...updates });
    }
    updateAudio({ sfxSlots: slots });
  };

  return (
    <div className="space-y-4 text-xs font-mono select-none">
      <div className="text-xs font-bold text-cyan-400 border-b border-white/10 pb-2">
        音频与音效管理 (AUDIO & SFX SLOTS)
      </div>

      {/* 主音量控制 */}
      <div className="bg-[#120e24] p-3 rounded border border-white/10 space-y-2.5">
        <div className="flex justify-between items-center">
          <span className="text-gray-300 font-bold text-[11px] flex items-center gap-1.5">
            <Volume2 size={13} className="text-cyan-400" />
            <span>主音量 (Master Volume)</span>
          </span>
          <span className="text-cyan-300 font-bold">{Math.round(audio.masterVolume * 100)}%</span>
        </div>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={audio.masterVolume}
          onChange={e => updateAudio({ masterVolume: parseFloat(e.target.value) })}
          className="w-full accent-cyan-400 cursor-pointer"
        />

        <div className="flex gap-4 pt-1">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={audio.sfxEnabled}
              onChange={e => updateAudio({ sfxEnabled: e.target.checked })}
              className="accent-cyan-400 cursor-pointer"
            />
            <span className="text-gray-300">启用音效</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={audio.bgmEnabled}
              onChange={e => updateAudio({ bgmEnabled: e.target.checked })}
              className="accent-cyan-400 cursor-pointer"
            />
            <span className="text-gray-300">启用背景音乐</span>
          </label>
        </div>
      </div>

      {/* BGM 设置 */}
      <div className="bg-[#120e24] p-3 rounded border border-white/10 space-y-2">
        <span className="text-gray-300 font-bold text-[11px] flex items-center gap-1.5">
          <Music size={13} className="text-amber-400" />
          <span>背景音乐 (BGM Config)</span>
        </span>
        <input
          type="text"
          placeholder="BGM 音频文件 URL (如 /audio/bgm.mp3)"
          value={audio.bgm?.fileUrl || ''}
          onChange={e =>
            updateAudio({
              bgm: {
                fileUrl: e.target.value,
                volume: audio.bgm?.volume ?? 0.8,
                loop: true,
              },
            })
          }
          className="w-full bg-[#1b1535] border border-white/15 rounded px-2.5 py-1.5 text-white"
        />
      </div>

      {/* 音效槽位列表 */}
      <div className="space-y-2">
        <span className="text-gray-400 font-semibold">音效槽位 (SFX Slots)</span>
        {ALL_SFX_EVENTS.map(item => {
          const slot = audio.sfxSlots.find(s => s.event === item.id) || {
            event: item.id,
            source: 'none',
          };
          return (
            <div key={item.id} className="bg-[#120e24] p-2.5 rounded border border-white/10 flex flex-col gap-2">
              <div className="flex justify-between items-center">
                <span className="text-cyan-300 font-medium text-[11px]">{item.label}</span>
                <select
                  value={slot.source}
                  onChange={e => updateSlot(item.id, { source: e.target.value as any })}
                  className="bg-[#1b1535] border border-white/15 rounded px-2 py-0.5 text-white text-[11px]"
                >
                  <option value="procedural_synth">原生算法合成</option>
                  <option value="custom_file">自定义音频文件</option>
                  <option value="none">静音 (None)</option>
                </select>
              </div>

              {slot.source === 'custom_file' && (
                <input
                  type="text"
                  placeholder="音频 URL (wav/mp3/ogg)"
                  value={slot.fileUrl || ''}
                  onChange={e => updateSlot(item.id, { fileUrl: e.target.value })}
                  className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white text-[10px]"
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
