import React, { useRef, useState, useEffect } from 'react';
import { GameEngine } from '../../runtime/GameEngine';

interface VirtualJoystickProps {
  engine: GameEngine | null;
  touchMode: 'relative_drag' | 'virtual_joystick' | 'hybrid';
  fireMode: 'auto' | 'manual' | 'selectable';
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({
  engine,
  touchMode,
  fireMode,
}) => {
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isFocusActive, setIsFocusActive] = useState(false);
  const joystickRef = useRef<HTMLDivElement>(null);
  const touchIdRef = useRef<number | null>(null);

  const radius = 45;

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!joystickRef.current || touchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    touchIdRef.current = touch.identifier;
    setIsDragging(true);
    updateKnob(touch.clientX, touch.clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === touchIdRef.current) {
        updateKnob(touch.clientX, touch.clientY);
        break;
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === touchIdRef.current) {
        touchIdRef.current = null;
        setIsDragging(false);
        setKnobPos({ x: 0, y: 0 });
        if (engine) {
          engine.input.setJoystickVector(0, 0);
        }
        break;
      }
    }
  };

  const updateKnob = (clientX: number, clientY: number) => {
    if (!joystickRef.current || !engine) return;
    const rect = joystickRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const clampedDist = Math.min(radius, dist);
    const angle = Math.atan2(dy, dx);

    const kx = Math.cos(angle) * clampedDist;
    const ky = Math.sin(angle) * clampedDist;
    setKnobPos({ x: kx, y: ky });

    const normX = clampedDist > 0 ? (kx / radius) : 0;
    const normY = clampedDist > 0 ? (ky / radius) : 0;
    engine.input.setJoystickVector(normX, normY);
  };

  const toggleFocus = () => {
    if (!engine) return;
    const next = !isFocusActive;
    setIsFocusActive(next);
    engine.input.isVirtualFocus = next;
  };

  const triggerBomb = () => {
    if (!engine) return;
    engine.input.isVirtualBomb = true;
  };

  const showJoystick = touchMode === 'virtual_joystick' || touchMode === 'hybrid';

  return (
    <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-20">
      {/* 左下角虚拟摇杆 */}
      {showJoystick && (
        <div
          ref={joystickRef}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          className="absolute left-6 bottom-6 w-28 h-28 rounded-full bg-white/5 border-2 border-white/20 backdrop-blur-xs flex items-center justify-center pointer-events-auto touch-none shadow-xl"
        >
          {/* 摇杆中心按钮 */}
          <div
            className={`w-12 h-12 rounded-full shadow-md transition-transform duration-75 flex items-center justify-center border ${
              isDragging ? 'bg-cyan-500/80 border-cyan-300 scale-95' : 'bg-white/20 border-white/40'
            }`}
            style={{
              transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
            }}
          >
            <div className="w-4 h-4 rounded-full bg-white/60" />
          </div>
        </div>
      )}

      {/* 右下角辅助动作按钮 */}
      <div className="absolute right-6 bottom-6 flex flex-col gap-3 pointer-events-auto items-end">
        {/* 特殊技能 / Bomb 按钮 */}
        <button
          onClick={triggerBomb}
          className="w-14 h-14 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-400 border-2 border-emerald-300 text-white font-bold text-xs shadow-lg active:scale-90 flex flex-col items-center justify-center leading-none"
        >
          <span>SPECIAL</span>
          <span className="text-[9px] opacity-80 mt-0.5">BOMB</span>
        </button>

        {/* Focus 低速精细移动按键 */}
        <button
          onClick={toggleFocus}
          className={`w-14 h-14 rounded-full border-2 font-bold text-xs shadow-lg active:scale-90 flex flex-col items-center justify-center transition-all ${
            isFocusActive
              ? 'bg-rose-600 border-rose-300 text-white'
              : 'bg-white/10 border-white/30 text-white/80'
          }`}
        >
          <span>FOCUS</span>
          <span className="text-[9px] opacity-80 mt-0.5">{isFocusActive ? 'ON' : 'OFF'}</span>
        </button>
      </div>
    </div>
  );
};
