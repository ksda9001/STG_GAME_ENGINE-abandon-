import { EmitterConfig, PhaseConfig, ProjectConfig } from '../schema/types';

export type McpWsMessageType =
  | 'PREVIEW_EMITTER'
  | 'ADD_EMITTER'
  | 'UPDATE_EMITTER'
  | 'REMOVE_EMITTER'
  | 'CREATE_PHASE'
  | 'UPDATE_PHASE'
  | 'UPDATE_PROJECT';

export interface McpWsMessage {
  type: McpWsMessageType;
  emitter?: EmitterConfig;
  emitterId?: string;
  phaseId?: string;
  phase?: Partial<PhaseConfig>;
  changes?: Record<string, any>;
  project?: ProjectConfig;
  timestamp: number;
}
