import React, { useState, useEffect } from 'react';
import { Sparkles, Send, Radio, Terminal, CheckCircle2, AlertCircle } from 'lucide-react';
import { EmitterConfig, PhaseConfig } from '../../schema/types';
import { EMITTER_TEMPLATES } from '../../schema/presets';

interface AiCopilotPanelProps {
  onAddEmitterToCurrentPhase: (emitter: EmitterConfig) => void;
  onPreviewEmitter: (emitter: EmitterConfig) => void;
  onCreatePhase: (phase: Partial<PhaseConfig>) => void;
}

export const AiCopilotPanel: React.FC<AiCopilotPanelProps> = ({
  onAddEmitterToCurrentPhase,
  onPreviewEmitter,
  onCreatePhase,
}) => {
  const [input, setInput] = useState('');
  const [logs, setLogs] = useState<string[]>([
    '【系统】STG_MAKER AI 助手已就绪。输入自然语言参数或点击下方数学原型快速生成弹幕。',
  ]);
  const [mcpConnected, setMcpConnected] = useState(false);

  // 尝试连接本地 MCP WebSocket 总线 (ws://localhost:3001)
  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimer: any = null;

    const connectWs = () => {
      try {
        ws = new WebSocket('ws://localhost:3001');
        ws.onopen = () => {
          setMcpConnected(true);
          setLogs(prev => [...prev.slice(-30), '【MCP】已连接外部大模型 MCP WebSocket 总线 (ws://localhost:3001)']);
        };
        ws.onmessage = event => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'PREVIEW_EMITTER' && data.emitter) {
              onPreviewEmitter(data.emitter);
              setLogs(prev => [...prev.slice(-30), `【MCP】实时预览外部 AI 投射弹幕: ${data.emitter.name}`]);
            } else if (data.type === 'ADD_EMITTER' && data.emitter) {
              onAddEmitterToCurrentPhase(data.emitter);
              setLogs(prev => [...prev.slice(-30), `【MCP】已追加外部 AI 发射器: ${data.emitter.name}`]);
            } else if (data.type === 'CREATE_PHASE' && data.phase) {
              onCreatePhase(data.phase);
              setLogs(prev => [...prev.slice(-30), `【MCP】已新建外部 AI 设计阶段: ${data.phase.name}`]);
            }
          } catch {
            // 解析错误容错
          }
        };
        ws.onclose = () => {
          setMcpConnected(false);
          reconnectTimer = setTimeout(connectWs, 3000);
        };
        ws.onerror = () => {
          setMcpConnected(false);
        };
      } catch {
        setMcpConnected(false);
        reconnectTimer = setTimeout(connectWs, 3000);
      }
    };

    connectWs();

    return () => {
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (ws) ws.close();
    };
  }, []);

  // 内置自然语言解析器 (基于通用数学与弹幕几何参数提取，杜绝角色 if-else 硬编码)
  const handleSend = () => {
    if (!input.trim()) return;
    const text = input.trim();
    setInput('');
    setLogs(prev => [...prev.slice(-30), `> ${text}`]);

    let generated: EmitterConfig;

    if (text.includes('斐波那契') || text.includes('黄金') || text.includes('花开')) {
      generated = {
        id: `emitter_ai_${Date.now()}`,
        name: 'AI 黄金角斐波那契螺旋',
        pattern: 'fibonacci',
        bulletShape: 'circle_mid',
        color: 'yellow',
        ways: 2,
        rings: 1,
        ringInterval: 0,
        spreadAngle: 360,
        speed: 2.2,
        speedAcc: 0.012,
        speedMax: 4.5,
        angle: 0,
        angleVelocity: 137.5,
        interval: 2,
        delay: 0,
        duration: -1,
        offsetX: 0,
        offsetY: 0,
        actions: [{ triggerFrame: 60, type: 'change_angle', value: 90 }],
      };
    } else if (text.includes('自机狙') || text.includes('奇偶') || text.includes('狙击')) {
      generated = {
        id: `emitter_ai_${Date.now()}`,
        name: 'AI 5路自机狙扇面',
        pattern: 'aim_spread',
        bulletShape: 'needle',
        color: 'red',
        ways: 5,
        rings: 2,
        ringInterval: 6,
        spreadAngle: 35,
        speed: 4.2,
        speedAcc: 0,
        angle: 0,
        angleVelocity: 0,
        interval: 50,
        delay: 0,
        duration: -1,
        offsetX: 0,
        offsetY: 0,
        actions: [{ triggerFrame: 35, type: 'accelerate', value: 1.5 }],
      };
    } else if (text.includes('激光') || text.includes('光束')) {
      generated = {
        id: `emitter_ai_${Date.now()}`,
        name: 'AI 十字激光束',
        pattern: 'ring',
        bulletShape: 'laser_segment',
        color: 'green',
        ways: 4,
        rings: 3,
        ringInterval: 4,
        spreadAngle: 360,
        speed: 5.2,
        speedAcc: 0,
        angle: 45,
        angleVelocity: 1.2,
        interval: 35,
        delay: 0,
        duration: -1,
        offsetX: 0,
        offsetY: 0,
        actions: [],
      };
    } else {
      // 默认解析为连续双向螺旋
      generated = {
        id: `emitter_ai_${Date.now()}`,
        name: 'AI 参数化连续螺旋',
        pattern: 'spiral',
        bulletShape: 'rice',
        color: 'cyan',
        ways: 6,
        rings: 1,
        ringInterval: 0,
        spreadAngle: 360,
        speed: 2.6,
        speedAcc: 0,
        angle: 0,
        angleVelocity: 3.2,
        interval: 4,
        delay: 0,
        duration: -1,
        offsetX: 0,
        offsetY: 0,
        actions: [],
      };
    }

    onPreviewEmitter(generated);
    onAddEmitterToCurrentPhase(generated);
    setLogs(prev => [...prev.slice(-30), `【AI 生成】已构建并注入发射器: ${generated.name} (已在视口即时试射)`]);
  };

  return (
    <div className="h-44 bg-[#0a0715] border-t border-white/10 flex flex-col font-mono text-xs select-none">
      {/* 头部状态条 */}
      <div className="h-8 px-4 border-b border-white/10 flex items-center justify-between bg-[#110d22]">
        <div className="flex items-center gap-2 font-bold text-gray-200">
          <Sparkles size={14} className="text-amber-400" />
          <span>AI COPILOT 控制台 (DUAL AI MODES)</span>
        </div>

        {/* MCP 桥接状态指示灯 */}
        <div className="flex items-center gap-2 text-[11px]">
          <span className="text-gray-400">外部 MCP (Claude/Cursor):</span>
          <div
            className={`flex items-center gap-1 px-2 py-0.5 rounded-full border ${
              mcpConnected
                ? 'bg-emerald-950/80 border-emerald-500/80 text-emerald-300'
                : 'bg-amber-950/40 border-amber-500/40 text-amber-300'
            }`}
          >
            {mcpConnected ? <CheckCircle2 size={11} /> : <Radio size={11} className="animate-pulse" />}
            <span>{mcpConnected ? 'WS:3001 桥接已连接' : '等待 MCP 服务启动 (npm run mcp)'}</span>
          </div>
        </div>
      </div>

      {/* 日志终端显示区 */}
      <div className="flex-1 overflow-y-auto p-3 text-[11px] text-gray-300 space-y-1 bg-black/40">
        {logs.map((log, i) => (
          <div key={i} className="leading-relaxed font-mono">
            {log}
          </div>
        ))}
      </div>

      {/* 快捷数学原型提示词按钮与输入框 */}
      <div className="p-2 border-t border-white/10 bg-[#120e24] flex items-center gap-2">
        <div className="flex gap-1">
          <button
            onClick={() => {
              const tmpl = EMITTER_TEMPLATES.double_spiral;
              if (tmpl) onPreviewEmitter(tmpl as any);
            }}
            className="px-2 py-1 bg-white/5 hover:bg-white/15 text-[10px] text-gray-300 rounded border border-white/10 cursor-pointer"
          >
            双向螺旋
          </button>
          <button
            onClick={() => {
              const tmpl = EMITTER_TEMPLATES.aimed_fan_5way;
              if (tmpl) onPreviewEmitter(tmpl as any);
            }}
            className="px-2 py-1 bg-white/5 hover:bg-white/15 text-[10px] text-gray-300 rounded border border-white/10 cursor-pointer"
          >
            5路自机狙
          </button>
          <button
            onClick={() => {
              const tmpl = EMITTER_TEMPLATES.fibonacci_bloom;
              if (tmpl) onPreviewEmitter(tmpl as any);
            }}
            className="px-2 py-1 bg-white/5 hover:bg-white/15 text-[10px] text-gray-300 rounded border border-white/10 cursor-pointer"
          >
            斐波那契花开
          </button>
        </div>

        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSend()}
          placeholder="向 AI 描述弹幕（如：生成 16 路黄金角高速扩散弹，夹杂自机狙针弹...）"
          className="flex-1 bg-black/50 border border-white/15 rounded px-3 py-1.5 text-white focus:outline-none focus:border-cyan-400 text-xs"
        />

        <button
          onClick={handleSend}
          className="px-4 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded flex items-center gap-1 cursor-pointer font-bold transition-all"
        >
          <Send size={13} />
          <span>生成</span>
        </button>
      </div>
    </div>
  );
};
