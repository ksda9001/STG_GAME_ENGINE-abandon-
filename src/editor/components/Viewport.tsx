import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Crosshair, Gamepad2, Zap } from 'lucide-react';
import { ProjectConfig } from '../../schema/types';
import { GameEngine, GameEngineStats, GameState } from '../../runtime/GameEngine';
import { GameHud } from './GameHud';
import { PhaseBanner } from './PhaseBanner';
import { VirtualJoystick } from './VirtualJoystick';

interface ViewportProps {
  project: ProjectConfig;
  onEngineReady?: (engine: GameEngine) => void;
  onUpdateInput?: (updatedInput: Partial<ProjectConfig['input']>) => void;
}

export const Viewport: React.FC<ViewportProps> = ({
  project,
  onEngineReady,
  onUpdateInput,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [stats, setStats] = useState<GameEngineStats | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [showHitboxes, setShowHitboxes] = useState(true);

  // 初始化引擎与主循环
  useEffect(() => {
    if (!canvasRef.current) return;

    const engine = new GameEngine(project, canvasRef.current);
    engineRef.current = engine;
    engine.start();

    if (onEngineReady) {
      onEngineReady(engine);
    }

    // 统计刷新定时器 (每 100ms 更新 UI 统计)
    const statsInterval = setInterval(() => {
      if (engineRef.current) {
        const s = engineRef.current.getStats();
        setStats(s);
        setIsPaused(s.gameState === GameState.PAUSED);
      }
    }, 100);

    return () => {
      clearInterval(statsInterval);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // 项目属性热更新
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.updateProject(project);
    }
  }, [project]);

  // 控制条动作
  const handleTogglePlay = () => {
    if (!engineRef.current) return;
    if (isPaused) {
      engineRef.current.resume();
      setIsPaused(false);
    } else {
      engineRef.current.pause();
      setIsPaused(true);
    }
  };

  const handleRestart = () => {
    if (!engineRef.current) return;
    engineRef.current.restartCurrentPhase();
  };

  const handleToggleHitboxes = () => {
    if (!engineRef.current) return;
    const next = !showHitboxes;
    setShowHitboxes(next);
    engineRef.current.renderer.showHitboxes = next;
  };

  // 触屏滑动事件转发到 InputManager (相对滑动模式)
  const handleTouchStart = (e: React.TouchEvent) => {
    if (!engineRef.current) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      engineRef.current.input.handleTouchStart(t.identifier, t.clientX, t.clientY);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!engineRef.current) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      engineRef.current.input.handleTouchMove(t.identifier, t.clientX, t.clientY);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!engineRef.current) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      engineRef.current.input.handleTouchEnd(t.identifier);
    }
  };

  return (
    <div className="flex-1 h-full flex flex-col items-center justify-center p-4 bg-[#05040a] relative overflow-hidden select-none">
      {/* 游戏舞台外框容器 (尺寸动态由 project.stageWidth / stageHeight 决定) */}
      <div
        className="relative shadow-[0_0_50px_rgba(0,0,0,0.8)] border border-white/15 rounded-lg overflow-hidden bg-black"
        style={{
          width: `${project.stageWidth}px`,
          height: `${project.stageHeight}px`,
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
        <canvas
          ref={canvasRef}
          width={project.stageWidth}
          height={project.stageHeight}
          className="block w-full h-full cursor-crosshair touch-none"
        />

        {/* 覆盖层: HUD 数值面板 */}
        {stats && <GameHud stats={stats} hud={project.hud} />}

        {/* 覆盖层: 阶段横幅演出 */}
        {stats && <PhaseBanner banner={stats.announcementBanner} />}

        {/* 仅当用户在设置中开启时，才显示虚拟触控摇杆与按键，避免遮挡画面 */}
        {project.input.showVirtualControls && (
          <VirtualJoystick
            engine={engineRef.current}
            touchMode={project.input.touchMode}
            fireMode={project.input.fireMode}
          />
        )}
      </div>

      {/* 底部播放与调试控制条 */}
      <div className="mt-3 flex items-center gap-2.5 bg-[#130f24] border border-white/10 px-4 py-2 rounded-full shadow-lg text-xs font-mono">
        <button
          onClick={handleTogglePlay}
          className="flex items-center gap-1.5 px-3 py-1 bg-cyan-600/80 hover:bg-cyan-500 text-white rounded-full transition-all cursor-pointer"
        >
          {isPaused ? <Play size={13} /> : <Pause size={13} />}
          <span>{isPaused ? 'RESUME' : 'PAUSE'}</span>
        </button>

        <button
          onClick={handleRestart}
          className="flex items-center gap-1.5 px-3 py-1 bg-white/10 hover:bg-white/20 text-gray-200 rounded-full transition-all cursor-pointer"
        >
          <RotateCcw size={13} />
          <span>RESTART</span>
        </button>

        <div className="w-px h-4 bg-white/20" />

        <button
          onClick={handleToggleHitboxes}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full transition-all cursor-pointer ${
            showHitboxes
              ? 'bg-rose-900/60 text-rose-300 border border-rose-500/30'
              : 'bg-white/5 text-gray-400'
          }`}
          title="显示/隐藏判定点与受击圈"
        >
          <Crosshair size={13} />
          <span>HITBOX</span>
        </button>

        <button
          onClick={() =>
            onUpdateInput?.({
              fireMode: project.input.fireMode === 'auto' ? 'manual' : 'auto',
            })
          }
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full transition-all cursor-pointer ${
            project.input.fireMode === 'auto'
              ? 'bg-amber-900/60 text-amber-300 border border-amber-500/40'
              : 'bg-white/5 text-gray-400 hover:text-white'
          }`}
          title="开火模式：自动开火 / 手动按键开火"
        >
          <Zap size={13} />
          <span>{project.input.fireMode === 'auto' ? '自动开火: 开' : '手动开火'}</span>
        </button>

        <button
          onClick={() =>
            onUpdateInput?.({
              showVirtualControls: !project.input.showVirtualControls,
            })
          }
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full transition-all cursor-pointer ${
            project.input.showVirtualControls
              ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-500/40'
              : 'bg-white/5 text-gray-400 hover:text-white'
          }`}
          title="在视口上显示或隐藏触屏按键/虚拟摇杆"
        >
          <Gamepad2 size={13} />
          <span>{project.input.showVirtualControls ? '触控按键: 显' : '触控按键: 隐'}</span>
        </button>
      </div>
    </div>
  );
};

