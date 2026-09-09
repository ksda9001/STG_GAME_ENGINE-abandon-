import React from 'react';
import { GameEngineStats } from '../../runtime/GameEngine';

interface PhaseBannerProps {
  banner: GameEngineStats['announcementBanner'];
}

export const PhaseBanner: React.FC<PhaseBannerProps> = ({ banner }) => {
  if (!banner || !banner.active) return null;

  const progress = banner.timer / (banner.maxTimer || 180);
  const opacity = progress > 0.85 ? (1 - progress) / 0.15 : progress < 0.15 ? progress / 0.15 : 1;

  return (
    <div
      className="absolute top-24 right-0 max-w-[90%] pointer-events-none transition-all duration-100 flex items-center shadow-2xl rounded-l-lg overflow-hidden border-l-4 border-y border-white/20"
      style={{
        backgroundColor: banner.backgroundColor || '#1c1033',
        color: banner.textColor || '#00e5ff',
        opacity: Math.max(0, Math.min(1, opacity)),
        transform: `translateX(${(1 - Math.min(1, opacity * 1.2)) * 30}px)`,
      }}
    >
      {/* 装饰徽章 */}
      {banner.iconText && (
        <div className="px-3.5 py-3 text-lg font-bold flex items-center justify-center bg-black/30 border-r border-white/10">
          {banner.iconText}
        </div>
      )}

      {/* 阶段名称与详情 */}
      <div className="px-4 py-2 flex flex-col justify-center select-none font-mono">
        <span className="text-xs uppercase tracking-widest opacity-70 font-semibold">
          {banner.bossName || 'BOSS PHASE'}
        </span>
        <span className="text-sm md:text-base font-extrabold tracking-wide drop-shadow-md">
          {banner.name}
        </span>
        {banner.subtitle && (
          <span className="text-[10px] opacity-60 italic">{banner.subtitle}</span>
        )}
        {banner.bonus > 0 && (
          <span className="text-[10px] text-amber-300 font-bold mt-0.5">
            CLEAR BONUS: +{banner.bonus.toLocaleString()}
          </span>
        )}
      </div>
    </div>
  );
};
