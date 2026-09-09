import React from 'react';
import { BackgroundConfig, BackgroundLayerConfig } from '../../schema/types';
import { Plus, Trash2, Layers, Image, Film, Sparkles, Box, Upload } from 'lucide-react';

interface BackgroundEditorProps {
  background: BackgroundConfig;
  onChange: (updatedBg: BackgroundConfig) => void;
}

export const BackgroundEditor: React.FC<BackgroundEditorProps> = ({ background, onChange }) => {
  const layers = background.layers || [];

  const updateBackground = (updates: Partial<BackgroundConfig>) => {
    onChange({ ...background, ...updates });
  };

  const handleAddLayer = (type: BackgroundLayerConfig['type']) => {
    let newLayer: BackgroundLayerConfig;
    if (type === 'image' || type === '2d_scroll') {
      newLayer = {
        id: `bg_img_${Date.now()}`,
        type: 'image',
        scrollSpeedX: 0,
        scrollSpeedY: 1.0,
        scale: 1.0,
        opacity: 0.9,
        blending: 'normal',
      };
    } else if (type === 'video') {
      newLayer = {
        id: `bg_vid_${Date.now()}`,
        type: 'video',
        playbackRate: 1.0,
        scale: 1.0,
        opacity: 0.85,
      };
    } else if (type === '3d_geometry') {
      newLayer = {
        id: `bg_geo_${Date.now()}`,
        type: '3d_geometry',
        geometryType: 'cylinders',
        geometryCount: 16,
        geometryColor: '#224466',
        geometryColorAlt: '#0c1a29',
        geometrySpread: 35,
        positionZ: -10,
      };
    } else {
      newLayer = {
        id: `bg_ptc_${Date.now()}`,
        type: 'particle',
        particleCount: 100,
        particleColor: '#00e5ff',
        particleSize: 2.5,
        particleSpeedY: 0.8,
        particleSpread: 60,
      };
    }

    updateBackground({ layers: [...layers, newLayer] });
  };

  const handleDeleteLayer = (idx: number) => {
    updateBackground({ layers: layers.filter((_, i) => i !== idx) });
  };

  const updateLayer = (idx: number, updates: Partial<BackgroundLayerConfig>) => {
    const updated = [...layers];
    updated[idx] = { ...updated[idx], ...updates };
    updateBackground({ layers: updated });
  };

  const handleImageUpload = (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const dataUrl = ev.target?.result as string;
      if (dataUrl) {
        updateLayer(idx, { textureUrl: dataUrl });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleVideoUpload = (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    updateLayer(idx, { videoUrl: objectUrl });
    e.target.value = '';
  };

  return (
    <div className="space-y-4 text-xs font-mono select-none">
      <div className="text-xs font-bold text-cyan-400 border-b border-white/10 pb-2">
        背景图层与视频视效 (BACKGROUND STACK)
      </div>

      {/* 全局环境色 */}
      <div className="space-y-1">
        <label className="text-gray-400">背景环境底色 (Ambient Base Color)</label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={background.ambientColor || '#0a0815'}
            onChange={e => updateBackground({ ambientColor: e.target.value })}
            className="w-8 h-8 rounded border border-white/20 bg-transparent cursor-pointer"
          />
          <span className="text-gray-300">{background.ambientColor || '#0a0815'}</span>
        </div>
      </div>

      {/* 快捷新建多类型背景图层按钮 */}
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => handleAddLayer('image')}
          className="py-1.5 px-2 bg-blue-800/60 hover:bg-blue-700 text-white rounded border border-blue-500/30 flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Image size={13} />
          <span>+ 图片滚动层</span>
        </button>
        <button
          onClick={() => handleAddLayer('video')}
          className="py-1.5 px-2 bg-emerald-800/60 hover:bg-emerald-700 text-white rounded border border-emerald-500/30 flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Film size={13} />
          <span>+ 视频背景层</span>
        </button>
        <button
          onClick={() => handleAddLayer('3d_geometry')}
          className="py-1.5 px-2 bg-cyan-800/60 hover:bg-cyan-700 text-white rounded border border-cyan-500/30 flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Box size={13} />
          <span>+ 3D 几何层</span>
        </button>
        <button
          onClick={() => handleAddLayer('particle')}
          className="py-1.5 px-2 bg-purple-800/60 hover:bg-purple-700 text-white rounded border border-purple-500/30 flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Sparkles size={13} />
          <span>+ 粒子特效层</span>
        </button>
      </div>

      {/* 图层列表 */}
      <div className="space-y-2.5">
        {layers.length === 0 ? (
          <div className="text-center text-gray-500 py-6 italic">暂无背景层，纯黑底层</div>
        ) : (
          layers.map((layer, idx) => (
            <div key={layer.id || idx} className="bg-[#120e24] p-3 rounded border border-white/10 space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                  <Layers size={13} />
                  <span>
                    层 #{idx + 1}:{' '}
                    {layer.type === 'image' || layer.type === '2d_scroll'
                      ? '图片滚动层'
                      : layer.type === 'video'
                      ? '视频背景层'
                      : layer.type === '3d_geometry'
                      ? '3D 几何体群'
                      : '粒子群'}
                  </span>
                </span>
                <button
                  onClick={() => handleDeleteLayer(idx)}
                  className="text-gray-400 hover:text-rose-400 cursor-pointer"
                  title="删除图层"
                >
                  <Trash2 size={13} />
                </button>
              </div>

              {/* A. 图片滚动图层配置 */}
              {(layer.type === 'image' || layer.type === '2d_scroll') && (
                <div className="space-y-2.5 pt-1 border-t border-white/5">
                  {layer.textureUrl ? (
                    <div className="flex items-center gap-3 bg-black/40 p-2 rounded border border-white/10">
                      <img
                        src={layer.textureUrl}
                        alt="Bg Preview"
                        className="w-14 h-14 object-cover rounded border border-white/10"
                      />
                      <div className="flex-1 space-y-1">
                        <div className="text-[10px] text-cyan-300 font-bold">已挂载图片纹理</div>
                        <label className="text-[10px] text-gray-400 hover:text-white underline cursor-pointer">
                          更换图片
                          <input
                            type="file"
                            accept="image/*"
                            onChange={e => handleImageUpload(idx, e)}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  ) : (
                    <label className="flex items-center justify-center gap-2 p-3 border-2 border-dashed border-white/20 rounded hover:border-cyan-400 bg-black/20 cursor-pointer">
                      <Upload size={14} className="text-gray-400" />
                      <span className="text-[10px] text-gray-300">点击上传本地图片 (PNG/JPG/WebP)</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={e => handleImageUpload(idx, e)}
                        className="hidden"
                      />
                    </label>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-gray-400">Y 轴滚动速度</span>
                        <span className="text-cyan-300 font-bold">
                          {(layer.scrollSpeedY !== undefined ? layer.scrollSpeedY : 1.0).toFixed(1)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="-5"
                        max="10"
                        step="0.5"
                        value={layer.scrollSpeedY !== undefined ? layer.scrollSpeedY : 1.0}
                        onChange={e => updateLayer(idx, { scrollSpeedY: parseFloat(e.target.value) })}
                        className="w-full accent-cyan-400 cursor-pointer"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-gray-400">图层透明度</span>
                        <span className="text-cyan-300 font-bold">
                          {(layer.opacity !== undefined ? layer.opacity : 0.9).toFixed(2)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={layer.opacity !== undefined ? layer.opacity : 0.9}
                        onChange={e => updateLayer(idx, { opacity: parseFloat(e.target.value) })}
                        className="w-full accent-cyan-400 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* B. 视频背景图层配置 */}
              {layer.type === 'video' && (
                <div className="space-y-2.5 pt-1 border-t border-white/5">
                  {layer.videoUrl ? (
                    <div className="flex items-center gap-3 bg-black/40 p-2 rounded border border-white/10">
                      <video
                        src={layer.videoUrl}
                        className="w-16 h-12 object-cover rounded border border-white/10"
                        muted
                        autoPlay
                        loop
                      />
                      <div className="flex-1 space-y-1">
                        <div className="text-[10px] text-emerald-300 font-bold">已挂载视频源</div>
                        <label className="text-[10px] text-gray-400 hover:text-white underline cursor-pointer">
                          更换视频
                          <input
                            type="file"
                            accept="video/mp4,video/webm"
                            onChange={e => handleVideoUpload(idx, e)}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  ) : (
                    <label className="flex items-center justify-center gap-2 p-3 border-2 border-dashed border-white/20 rounded hover:border-emerald-400 bg-black/20 cursor-pointer">
                      <Upload size={14} className="text-gray-400" />
                      <span className="text-[10px] text-gray-300">点击上传本地视频 (MP4 / WebM)</span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm"
                        onChange={e => handleVideoUpload(idx, e)}
                        className="hidden"
                      />
                    </label>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-gray-400">播放速率</span>
                        <span className="text-emerald-300 font-bold">
                          {(layer.playbackRate || 1.0).toFixed(1)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0.2"
                        max="2.5"
                        step="0.1"
                        value={layer.playbackRate || 1.0}
                        onChange={e => updateLayer(idx, { playbackRate: parseFloat(e.target.value) })}
                        className="w-full accent-emerald-400 cursor-pointer"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-gray-400">视频透明度</span>
                        <span className="text-emerald-300 font-bold">
                          {(layer.opacity !== undefined ? layer.opacity : 0.85).toFixed(2)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={layer.opacity !== undefined ? layer.opacity : 0.85}
                        onChange={e => updateLayer(idx, { opacity: parseFloat(e.target.value) })}
                        className="w-full accent-emerald-400 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* C. 3D 几何体群 */}
              {layer.type === '3d_geometry' && (
                <div className="space-y-2 pt-1 border-t border-white/5">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-gray-400 text-[10px]">几何类型</label>
                      <select
                        value={layer.geometryType || 'cylinders'}
                        onChange={e => updateLayer(idx, { geometryType: e.target.value as any })}
                        className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
                      >
                        <option value="cylinders">柱廊立柱 (Cylinders)</option>
                        <option value="grid">虚幻地面网格 (Grid)</option>
                        <option value="ring">旋转法阵光环 (Ring)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-gray-400 text-[10px]">主色调</label>
                      <input
                        type="color"
                        value={layer.geometryColor || '#224466'}
                        onChange={e => updateLayer(idx, { geometryColor: e.target.value })}
                        className="w-full h-7 rounded border border-white/15 bg-transparent cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* D. 粒子特效 */}
              {layer.type === 'particle' && (
                <div className="space-y-2 pt-1 border-t border-white/5">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-gray-400 text-[10px]">粒子数量</label>
                      <input
                        type="number"
                        value={layer.particleCount || 100}
                        onChange={e => updateLayer(idx, { particleCount: parseInt(e.target.value) || 50 })}
                        className="w-full bg-[#1b1535] border border-white/15 rounded px-2 py-1 text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-gray-400 text-[10px]">粒子色彩</label>
                      <input
                        type="color"
                        value={layer.particleColor || '#00e5ff'}
                        onChange={e => updateLayer(idx, { particleColor: e.target.value })}
                        className="w-full h-7 rounded border border-white/15 bg-transparent cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
