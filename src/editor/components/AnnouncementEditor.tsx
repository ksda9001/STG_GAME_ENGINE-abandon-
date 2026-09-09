import React from 'react';
import { PhaseAnnouncementConfig } from '../../schema/types';

interface AnnouncementEditorProps {
  announcement: PhaseAnnouncementConfig;
  onChange: (updatedAnnouncement: PhaseAnnouncementConfig) => void;
}

export const AnnouncementEditor: React.FC<AnnouncementEditorProps> = ({
  announcement,
  onChange,
}) => {
  const updateAnnouncement = (updates: Partial<PhaseAnnouncementConfig>) => {
    onChange({ ...announcement, ...updates });
  };

  return (
    <div className="space-y-4 text-xs font-mono select-none">
      <div className="text-xs font-bold text-cyan-400 border-b border-white/10 pb-2">
        阶段切换横幅演出 (PHASE ANNOUNCEMENT)
      </div>

      <div className="bg-[#120e24] p-3 rounded border border-white/10 space-y-3">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={announcement.enabled}
            onChange={e => updateAnnouncement({ enabled: e.target.checked })}
            className="accent-cyan-400 cursor-pointer"
          />
          <span className="text-gray-200 font-bold">启用进场横幅演出</span>
        </label>

        {announcement.enabled && (
          <div className="space-y-2.5 pt-2 border-t border-white/5">
            <div className="space-y-1">
              <label className="text-gray-400 text-[10px]">演出持续帧数 (60帧 = 1秒)</label>
              <input
                type="number"
                min="60"
                max="300"
                value={announcement.durationFrames}
                onChange={e =>
                  updateAnnouncement({ durationFrames: parseInt(e.target.value) || 160 })
                }
                className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-gray-400 text-[10px]">横幅背景色</label>
                <input
                  type="color"
                  value={announcement.backgroundColor || '#1b0d3a'}
                  onChange={e => updateAnnouncement({ backgroundColor: e.target.value })}
                  className="w-full h-7 rounded border border-white/15 bg-transparent cursor-pointer"
                />
              </div>
              <div className="space-y-1">
                <label className="text-gray-400 text-[10px]">标题文字色</label>
                <input
                  type="color"
                  value={announcement.textColor || '#00e5ff'}
                  onChange={e => updateAnnouncement({ textColor: e.target.value })}
                  className="w-full h-7 rounded border border-white/15 bg-transparent cursor-pointer"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-gray-400 text-[10px]">徽章文字 / 图标 (如 ★, ⚠, 符)</label>
              <input
                type="text"
                value={announcement.iconText || ''}
                onChange={e => updateAnnouncement({ iconText: e.target.value })}
                className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
