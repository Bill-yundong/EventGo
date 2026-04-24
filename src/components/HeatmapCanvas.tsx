import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HeatmapData } from '../types';

interface HeatmapCanvasProps {
  data: HeatmapData[];
  width?: number;
  height?: number;
  maxIntensity?: number;
  onDataPointClick?: (data: HeatmapData) => void;
  title?: string;
  showControls?: boolean;
}

interface HoverInfo {
  x: number;
  y: number;
  data: HeatmapData;
}

type ColorPalette = 'thermal' | 'viridis' | 'plasma' | 'magma' | 'inferno' | 'coolwarm';

const COLOR_PALETTES: Record<ColorPalette, string[]> = {
  thermal: ['#000033', '#000066', '#0000CC', '#0066FF', '#00CCFF', '#66FFCC', '#CCFF66', '#FFFF00', '#FF9900', '#FF0000'],
  viridis: ['#440154', '#482878', '#3e4989', '#31688e', '#26828e', '#1f9e89', '#35b779', '#6ece58', '#b5de2b', '#fde725'],
  plasma: ['#0d0887', '#46039f', '#7201a8', '#9c179e', '#bd3786', '#d8576b', '#ed7953', '#fb9f3a', '#fdca26', '#f0f921'],
  magma: ['#000004', '#180f3d', '#440f76', '#721f81', '#9e2f7f', '#cd4071', '#f1605d', '#fd9668', '#feca8d', '#fcfdbf'],
  inferno: ['#000004', '#1b0c41', '#4a0c6b', '#781c6d', '#a52c60', '#cf4446', '#ed6925', '#fb9b06', '#f7d13d', '#fcffa4'],
  coolwarm: ['#313695', '#4575b4', '#74add1', '#abd9e9', '#e0f3f8', '#ffffbf', '#fee090', '#fdae61', '#f46d43', '#d73027', '#a50026']
};

export const HeatmapCanvas = ({
  data,
  width = 800,
  height = 600,
  maxIntensity,
  onDataPointClick,
  title = '活动热力分布',
  showControls = true
}: HeatmapCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);
  const [selectedPalette, setSelectedPalette] = useState<ColorPalette>('thermal');
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [showLegend, setShowLegend] = useState(true);
  const [animatePoints, setAnimatePoints] = useState(true);
  const animationRef = useRef<number | null>(null);
  const timeRef = useRef(0);

  const actualMaxIntensity = maxIntensity ?? Math.max(...data.map(d => d.intensity), 1);

  const getColor = useCallback((intensity: number, palette: ColorPalette): string => {
    const colors = COLOR_PALETTES[palette];
    const normalized = Math.min(Math.max(intensity / actualMaxIntensity, 0), 1);
    const index = Math.min(Math.floor(normalized * colors.length), colors.length - 1);
    return colors[index];
  }, [actualMaxIntensity]);

  const getColorWithOpacity = useCallback((intensity: number, palette: ColorPalette, opacity: number): string => {
    const color = getColor(intensity, palette);
    const alpha = Math.round(opacity * 255).toString(16).padStart(2, '0');
    return color + alpha;
  }, [getColor]);

  const drawHeatmap = useCallback((ctx: CanvasRenderingContext2D, canvasWidth: number, canvasHeight: number) => {
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    const gridSize = 40;
    const cols = Math.ceil(canvasWidth / gridSize);
    const rows = Math.ceil(canvasHeight / gridSize);

    const intensityGrid: number[][] = [];
    
    for (let i = 0; i <= rows; i++) {
      intensityGrid[i] = [];
      for (let j = 0; j <= cols; j++) {
        const gridX = j * gridSize;
        const gridY = i * gridSize;
        
        let totalIntensity = 0;
        
        data.forEach(point => {
          const distance = Math.sqrt(
            Math.pow(point.x - gridX, 2) + Math.pow(point.y - gridY, 2)
          );
          
          const radius = 150;
          if (distance < radius) {
            const decay = 1 - (distance / radius);
            totalIntensity += point.intensity * Math.pow(decay, 2);
          }
        });
        
        intensityGrid[i][j] = totalIntensity;
      }
    }

    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const x = j * gridSize;
        const y = i * gridSize;
        
        const intensities = [
          intensityGrid[i][j],
          intensityGrid[i][j + 1],
          intensityGrid[i + 1][j],
          intensityGrid[i + 1][j + 1]
        ];
        
        const avgIntensity = intensities.reduce((a, b) => a + b, 0) / 4;
        
        if (avgIntensity > 0.01) {
          const gradient = ctx.createRadialGradient(
            x + gridSize / 2,
            y + gridSize / 2,
            0,
            x + gridSize / 2,
            y + gridSize / 2,
            gridSize
          );
          
          const centerColor = getColorWithOpacity(avgIntensity, selectedPalette, 0.8);
          const edgeColor = getColorWithOpacity(avgIntensity, selectedPalette, 0.1);
          
          gradient.addColorStop(0, centerColor);
          gradient.addColorStop(1, edgeColor);
          
          ctx.fillStyle = gradient;
          ctx.fillRect(x, y, gridSize, gridSize);
        }
      }
    }

    data.forEach((point, index) => {
      const pulseRadius = animatePoints 
        ? 10 + Math.sin(timeRef.current * 0.05 + index) * 3 
        : 10;
      
      const gradient = ctx.createRadialGradient(
        point.x,
        point.y,
        0,
        point.x,
        point.y,
        pulseRadius + 5
      );
      
      const pointColor = getColor(point.intensity, selectedPalette);
      gradient.addColorStop(0, pointColor + 'FF');
      gradient.addColorStop(0.7, pointColor + '80');
      gradient.addColorStop(1, pointColor + '00');
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(point.x, point.y, pulseRadius + 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pointColor;
      ctx.beginPath();
      ctx.arc(point.x, point.y, pulseRadius * 0.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(point.x, point.y, 2, 0, Math.PI * 2);
      ctx.fill();
    });
  }, [data, selectedPalette, getColor, getColorWithOpacity, animatePoints]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const animate = () => {
      if (animatePoints) {
        timeRef.current++;
      }
      drawHeatmap(ctx, width, height);
      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [data, width, height, drawHeatmap, animatePoints]);

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = width / rect.width;
    const scaleY = height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const hoveredPoint = data.find(point => {
      const distance = Math.sqrt(Math.pow(point.x - x, 2) + Math.pow(point.y - y, 2));
      return distance < 20;
    });

    if (hoveredPoint) {
      setHoverInfo({ x: e.clientX, y: e.clientY, data: hoveredPoint });
      canvas.style.cursor = 'pointer';
    } else {
      setHoverInfo(null);
      canvas.style.cursor = 'crosshair';
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !onDataPointClick) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = width / rect.width;
    const scaleY = height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const clickedPoint = data.find(point => {
      const distance = Math.sqrt(Math.pow(point.x - x, 2) + Math.pow(point.y - y, 2));
      return distance < 20;
    });

    if (clickedPoint) {
      onDataPointClick(clickedPoint);
    }
  };

  const generateSampleData = () => {
    const newData: HeatmapData[] = [];
    const clusterCount = 5 + Math.floor(Math.random() * 5);
    
    for (let c = 0; c < clusterCount; c++) {
      const centerX = 100 + Math.random() * (width - 200);
      const centerY = 100 + Math.random() * (height - 200);
      const pointsInCluster = 3 + Math.floor(Math.random() * 7);
      
      for (let i = 0; i < pointsInCluster; i++) {
        const angle = Math.random() * Math.PI * 2;
        const distance = Math.random() * 100;
        
        newData.push({
          x: centerX + Math.cos(angle) * distance,
          y: centerY + Math.sin(angle) * distance,
          intensity: 20 + Math.random() * 80,
          label: `区域${c + 1}-点${i + 1}`
        });
      }
    }
    
    return newData;
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-6xl mx-auto"
      >
        <h1 className="text-3xl font-bold text-center mb-2 text-gray-800">
          {title}
        </h1>
        <p className="text-center text-gray-600 mb-8">
          实时展示活动区域的热力分布情况
        </p>

        {showControls && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-gray-700">配色方案:</label>
                <select
                  value={selectedPalette}
                  onChange={(e) => setSelectedPalette(e.target.value as ColorPalette)}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="thermal">热力色</option>
                  <option value="viridis">Viridis</option>
                  <option value="plasma">Plasma</option>
                  <option value="magma">Magma</option>
                  <option value="inferno">Inferno</option>
                  <option value="coolwarm">冷暖渐变</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-gray-700">
                  <input
                    type="checkbox"
                    checked={animatePoints}
                    onChange={(e) => setAnimatePoints(e.target.checked)}
                    className="mr-2"
                  />
                  动画效果
                </label>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-gray-700">
                  <input
                    type="checkbox"
                    checked={showLegend}
                    onChange={(e) => setShowLegend(e.target.checked)}
                    className="mr-2"
                  />
                  显示图例
                </label>
              </div>

              <div className="flex-1" />

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setIsZoomed(!isZoomed)}
                className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-200"
              >
                {isZoomed ? '缩小' : '放大'}
              </motion.button>
            </div>
          </div>
        )}

        <div className="relative bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="relative" style={{ aspectRatio: `${width}/${height}` }}>
            <canvas
              ref={canvasRef}
              width={width}
              height={height}
              className={`w-full h-full ${isZoomed ? 'scale-125' : 'scale-100'} transition-transform duration-300`}
              onMouseMove={handleCanvasMouseMove}
              onMouseLeave={() => setHoverInfo(null)}
              onClick={handleCanvasClick}
            />

            <div className="absolute top-4 left-4 bg-black/50 text-white px-3 py-2 rounded-lg text-sm">
              <span className="font-mono">{data.length}</span> 个数据点
            </div>

            <AnimatePresence>
              {hoverInfo && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="absolute z-10 bg-white rounded-lg shadow-xl p-4 pointer-events-none"
                  style={{
                    left: hoverInfo.x + 15,
                    top: hoverInfo.y + 15
                  }}
                >
                  <p className="font-semibold text-gray-800 mb-1">
                    {hoverInfo.data.label}
                  </p>
                  <p className="text-sm text-gray-600">
                    强度: <span className="font-mono font-bold">{hoverInfo.data.intensity.toFixed(1)}</span>
                  </p>
                  <p className="text-xs text-gray-400">
                    位置: ({Math.round(hoverInfo.data.x)}, {Math.round(hoverInfo.data.y)})
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {showLegend && (
            <div className="p-4 border-t bg-gray-50">
              <div className="flex items-center justify-center gap-2">
                <span className="text-sm text-gray-500 mr-2">低</span>
                {COLOR_PALETTES[selectedPalette].map((color, index) => (
                  <div
                    key={index}
                    className="w-8 h-4 first:rounded-l last:rounded-r"
                    style={{ backgroundColor: color }}
                  />
                ))}
                <span className="text-sm text-gray-500 ml-2">高</span>
              </div>
              <p className="text-center text-xs text-gray-400 mt-2">
                强度范围: 0 - {actualMaxIntensity}
              </p>
            </div>
          )}
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            {
              label: '热门区域数',
              value: new Set(data.map(d => d.label.split('-')[0])).size.toString(),
              color: 'text-red-600'
            },
            {
              label: '最高强度',
              value: Math.max(...data.map(d => d.intensity), 0).toFixed(1),
              color: 'text-orange-600'
            },
            {
              label: '平均强度',
              value: data.length > 0 
                ? (data.reduce((sum, d) => sum + d.intensity, 0) / data.length).toFixed(1)
                : '0',
              color: 'text-blue-600'
            },
            {
              label: '覆盖范围',
              value: `${Math.min(100, Math.round(data.length * 3))}%`,
              color: 'text-green-600'
            }
          ].map((stat, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white rounded-xl shadow-lg p-4 text-center"
            >
              <p className="text-2xl font-bold" style={{ color: stat.color }}>
                {stat.value}
              </p>
              <p className="text-xs text-gray-500 mt-1">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
};

export { COLOR_PALETTES };
