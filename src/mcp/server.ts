import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { WebSocketServer, WebSocket } from 'ws';
import { DEMO_PROJECT, EMITTER_TEMPLATES } from '../schema/presets.js';
import { EmitterConfig, PhaseConfig, ProjectConfig } from '../schema/types.js';
import { McpWsMessage } from './types.js';

/**
 * STG_MAKER 标准 MCP 服务端
 * - Stdio 协议对接外部 AI 客户端 (Claude Desktop / Cursor / Antigravity)
 * - WebSocket 总线 (ws://localhost:3001) 毫秒级广播工具结果至浏览器编辑器画布
 */

let currentProject: ProjectConfig = JSON.parse(JSON.stringify(DEMO_PROJECT));

// 1. 初始化 WebSocket 广播服务器
const WS_PORT = 3001;
let wss: WebSocketServer | null = null;
const wsClients = new Set<WebSocket>();

try {
  wss = new WebSocketServer({ port: WS_PORT });
  wss.on('connection', ws => {
    wsClients.add(ws);
    // 连接成功时发送当前项目配置
    const initMsg: McpWsMessage = {
      type: 'UPDATE_PROJECT',
      project: currentProject,
      timestamp: Date.now(),
    };
    ws.send(JSON.stringify(initMsg));

    ws.on('close', () => {
      wsClients.delete(ws);
    });
  });
  console.error(`[STG_MAKER MCP] WebSocket 总线服务已监听: ws://localhost:${WS_PORT}`);
} catch (e) {
  console.error(`[STG_MAKER MCP] 启动 WebSocket 失败:`, e);
}

function broadcastWs(msg: McpWsMessage): void {
  const payload = JSON.stringify(msg);
  for (const client of wsClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

// 2. 初始化 MCP 服务端
const mcpServer = new Server(
  {
    name: 'stg-maker',
    version: '0.1.0',
  },
  {
    capabilities: {
      resources: {},
      tools: {},
    },
  }
);

// 3. 注册 MCP Resources
mcpServer.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: 'project://current',
        name: '当前 STG 游戏项目完整配置',
        description: '获取当前编辑器正在编辑的 ProjectConfig JSON 配置',
        mimeType: 'application/json',
      },
      {
        uri: 'library://emitter_templates',
        name: '经典数学弹幕模板库',
        description: '包含 16 环扩散、双向螺旋、自机狙、斐波那契黄金花开等经典数学弹幕参数',
        mimeType: 'application/json',
      },
    ],
  };
});

mcpServer.setRequestHandler(ReadResourceRequestSchema, async request => {
  const uri = request.params.uri;
  if (uri === 'project://current') {
    return {
      contents: [
        {
          uri,
          mimeType: 'application/json',
          text: JSON.stringify(currentProject, null, 2),
        },
      ],
    };
  }
  if (uri === 'library://emitter_templates') {
    return {
      contents: [
        {
          uri,
          mimeType: 'application/json',
          text: JSON.stringify(EMITTER_TEMPLATES, null, 2),
        },
      ],
    };
  }
  throw new Error(`Resource not found: ${uri}`);
});

// 4. 注册 MCP Tools
mcpServer.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'get_project_state',
        description: '获取当前 STG 工程全部数据 (阶段列表、自机配置、HUD与输入配置)',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'preview_emitter',
        description: '即时试射预览发射器 (投射至浏览器编辑器画布，不保存)',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string', description: '发射器名称' },
            pattern: {
              type: 'string',
              enum: ['ring', 'spiral', 'spread', 'aim_player', 'aim_spread', 'fibonacci', 'rose', 'flower_burst'],
            },
            bulletShape: {
              type: 'string',
              enum: ['circle_small', 'circle_mid', 'circle_big', 'rice', 'needle', 'scale', 'star', 'butterfly', 'laser_segment'],
            },
            color: {
              type: 'string',
              enum: ['red', 'dark_red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'dark_blue', 'purple', 'magenta', 'white', 'black'],
            },
            ways: { type: 'number', description: '发射条数' },
            speed: { type: 'number', description: '初速度 (px/frame)' },
            angleVelocity: { type: 'number', description: '旋转角速度 (度/frame)' },
            interval: { type: 'number', description: '发射频率帧间隔' },
            spreadAngle: { type: 'number', description: '展开扇面角度' },
          },
          required: ['name', 'pattern', 'bulletShape', 'color', 'ways', 'speed'],
        },
      },
      {
        name: 'create_phase',
        description: '为当前工程新建一个 Boss 攻击阶段',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string', description: '阶段名称' },
            bossName: { type: 'string', description: 'Boss 名字' },
            duration: { type: 'number', description: '倒计时秒数' },
            health: { type: 'number', description: '阶段血量' },
            clearBonus: { type: 'number', description: '通关奖分' },
          },
          required: ['name', 'bossName', 'duration', 'health'],
        },
      },
      {
        name: 'add_emitter',
        description: '向当前 Boss 阶段追加一个弹幕发射器',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string', description: '发射器名称' },
            pattern: {
              type: 'string',
              enum: ['ring', 'spiral', 'spread', 'aim_player', 'aim_spread', 'fibonacci', 'rose', 'flower_burst'],
            },
            bulletShape: { type: 'string' },
            color: { type: 'string' },
            ways: { type: 'number' },
            speed: { type: 'number' },
            angleVelocity: { type: 'number' },
            interval: { type: 'number' },
            spreadAngle: { type: 'number' },
          },
          required: ['name', 'pattern', 'ways', 'speed'],
        },
      },
      {
        name: 'generate_pattern',
        description: '根据数学几何模型生成复合弹幕参数并投射预览',
        inputSchema: {
          type: 'object',
          properties: {
            archetype: {
              type: 'string',
              enum: ['spiral_rose', 'fibonacci_bloom', 'aimed_fan_spread', 'pulsing_ring', 'cross_laser_grid', 'random_scatter'],
              description: '弹幕数学几何原型',
            },
          },
          required: ['archetype'],
        },
      },
    ],
  };
});

// 5. 处理 MCP Tool 调用
mcpServer.setRequestHandler(CallToolRequestSchema, async request => {
  const { name, arguments: args = {} } = request.params;

  if (name === 'get_project_state') {
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(currentProject, null, 2),
        },
      ],
    };
  }

  if (name === 'preview_emitter') {
    const emitter: EmitterConfig = {
      id: `mcp_preview_${Date.now()}`,
      name: (args.name as string) || 'MCP 预览发射器',
      pattern: (args.pattern as any) || 'ring',
      bulletShape: (args.bulletShape as any) || 'circle_mid',
      color: (args.color as any) || 'cyan',
      ways: (args.ways as number) || 16,
      rings: 1,
      ringInterval: 0,
      spreadAngle: (args.spreadAngle as number) || 360,
      speed: (args.speed as number) || 2.5,
      speedAcc: 0,
      angle: 0,
      angleVelocity: (args.angleVelocity as number) || 0,
      interval: (args.interval as number) || 20,
      delay: 0,
      duration: -1,
      offsetX: 0,
      offsetY: 0,
      actions: [],
    };

    broadcastWs({
      type: 'PREVIEW_EMITTER',
      emitter,
      timestamp: Date.now(),
    });

    return {
      content: [
        {
          type: 'text',
          text: `已向编辑器发送实时弹幕试射预览: ${emitter.name}`,
        },
      ],
    };
  }

  if (name === 'create_phase') {
    const newPhase: Partial<PhaseConfig> = {
      id: `phase_${Date.now()}`,
      name: (args.name as string) || 'AI 阶段',
      bossName: (args.bossName as string) || 'Nexus Core',
      duration: (args.duration as number) || 45,
      health: (args.health as number) || 3000,
      clearBonus: (args.clearBonus as number) || 10000000,
      emitters: [],
    };

    broadcastWs({
      type: 'CREATE_PHASE',
      phase: newPhase,
      timestamp: Date.now(),
    });

    return {
      content: [
        {
          type: 'text',
          text: `已在编辑器中新建攻击阶段: ${newPhase.name}`,
        },
      ],
    };
  }

  if (name === 'add_emitter') {
    const emitter: EmitterConfig = {
      id: `emitter_${Date.now()}`,
      name: (args.name as string) || '追加发射器',
      pattern: (args.pattern as any) || 'ring',
      bulletShape: (args.bulletShape as any) || 'circle_small',
      color: (args.color as any) || 'cyan',
      ways: (args.ways as number) || 12,
      rings: 1,
      ringInterval: 0,
      spreadAngle: (args.spreadAngle as number) || 360,
      speed: (args.speed as number) || 2.4,
      speedAcc: 0,
      angle: 0,
      angleVelocity: (args.angleVelocity as number) || 0,
      interval: (args.interval as number) || 20,
      delay: 0,
      duration: -1,
      offsetX: 0,
      offsetY: 0,
      actions: [],
    };

    broadcastWs({
      type: 'ADD_EMITTER',
      emitter,
      timestamp: Date.now(),
    });

    return {
      content: [
        {
          type: 'text',
          text: `已向当前阶段追加发射器: ${emitter.name}`,
        },
      ],
    };
  }

  if (name === 'generate_pattern') {
    const archetype = (args.archetype as string) || 'fibonacci_bloom';
    let emitter: EmitterConfig;

    if (archetype === 'fibonacci_bloom') {
      emitter = {
        id: `mcp_fib_${Date.now()}`,
        name: '黄金角斐波那契螺旋花开',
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
    } else if (archetype === 'aimed_fan_spread') {
      emitter = {
        id: `mcp_aim_${Date.now()}`,
        name: '5路自机奇偶狙',
        pattern: 'aim_spread',
        bulletShape: 'needle',
        color: 'red',
        ways: 5,
        rings: 2,
        ringInterval: 6,
        spreadAngle: 32,
        speed: 4.0,
        speedAcc: 0,
        angle: 0,
        angleVelocity: 0,
        interval: 45,
        delay: 0,
        duration: -1,
        offsetX: 0,
        offsetY: 0,
        actions: [{ triggerFrame: 35, type: 'accelerate', value: 1.5 }],
      };
    } else {
      emitter = {
        id: `mcp_spiral_${Date.now()}`,
        name: '双向螺旋流光',
        pattern: 'spiral',
        bulletShape: 'rice',
        color: 'magenta',
        ways: 4,
        rings: 1,
        ringInterval: 0,
        spreadAngle: 360,
        speed: 2.8,
        speedAcc: 0,
        angle: 0,
        angleVelocity: 3.6,
        interval: 3,
        delay: 0,
        duration: -1,
        offsetX: 0,
        offsetY: 0,
        actions: [],
      };
    }

    broadcastWs({
      type: 'PREVIEW_EMITTER',
      emitter,
      timestamp: Date.now(),
    });

    return {
      content: [
        {
          type: 'text',
          text: `数学模型 [${archetype}] 生成成功，已实时推送到编辑器预览: ${JSON.stringify(emitter, null, 2)}`,
        },
      ],
    };
  }

  throw new Error(`Tool not found: ${name}`);
});

// 6. 启动 Stdio 传输服务
async function main() {
  const transport = new StdioServerTransport();
  await mcpServer.connect(transport);
  console.error('[STG_MAKER MCP] Stdio 协议服务端就绪');
}

main().catch(error => {
  console.error('[STG_MAKER MCP] 致命错误:', error);
  process.exit(1);
});
