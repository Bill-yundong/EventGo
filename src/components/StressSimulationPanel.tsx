import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  SimulationConfig, 
  SimulationMetrics 
} from '../workers/registrationSimulator.worker';

const DEFAULT_CONFIG: SimulationConfig = {
  totalRequests: 1000,
  concurrentUsers: 50,
  rampUpSeconds: 30,
  durationSeconds: 120,
  thinkTimeMin: 500,
  thinkTimeMax: 2000,
  targetEndpoint: '/api/registration'
};

interface WorkerMessage {
  type: 'start' | 'stop' | 'pause' | 'resume' | 'config' | 'metrics' | 'progress' | 'complete' | 'error';
  data?: unknown;
}

export const StressSimulationPanel = () => {
  const [config, setConfig] = useState<SimulationConfig>(DEFAULT_CONFIG);
  const [metrics, setMetrics] = useState<SimulationMetrics | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const workerRef = useRef<Worker | null>(null);
  const logsEndRef = useRef<HTMLDivElement>(null);

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev.slice(-100), `[${timestamp}] ${message}`]);
  };

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const initWorker = () => {
    if (workerRef.current) {
      workerRef.current.terminate();
    }

    const worker = new Worker(
      new URL('../workers/registrationSimulator.worker', import.meta.url),
      { type: 'module' }
    );

    worker.onmessage = (e: MessageEvent<WorkerMessage>) => {
      const { type, data } = e.data;

      switch (type) {
        case 'progress':
          setMetrics(data as SimulationMetrics);
          break;

        case 'complete':
          setMetrics(data as SimulationMetrics);
          setIsRunning(false);
          setIsPaused(false);
          addLog('✅ 仿真完成');
          break;

        case 'error':
          addLog(`❌ 错误: ${(data as { message: string }).message}`);
          setIsRunning(false);
          break;

        case 'config':
          addLog('⚙️ 配置已更新');
          break;

        case 'stop':
          addLog('⏹️ 仿真已停止');
          setIsRunning(false);
          setIsPaused(false);
          break;

        case 'pause':
          addLog('⏸️ 仿真已暂停');
          setIsPaused(true);
          break;

        case 'resume':
          addLog('▶️ 仿真已恢复');
          setIsPaused(false);
          break;
      }
    };

    worker.onerror = (error) => {
      addLog(`❌ Worker 错误: ${error.message}`);
      setIsRunning(false);
    };

    workerRef.current = worker;
    return worker;
  };

  const startSimulation = () => {
    const worker = initWorker();
    
    worker.postMessage({ type: 'config', data: config });
    worker.postMessage({ type: 'start' });
    
    setIsRunning(true);
    setIsPaused(false);
    addLog(`🚀 开始仿真: ${config.totalRequests} 请求, ${config.concurrentUsers} 并发用户`);
  };

  const stopSimulation = () => {
    if (workerRef.current) {
      workerRef.current.postMessage({ type: 'stop' });
    }
  };

  const togglePause = () => {
    if (workerRef.current) {
      if (isPaused) {
        workerRef.current.postMessage({ type: 'resume' });
      } else {
        workerRef.current.postMessage({ type: 'pause' });
      }
    }
  };

  const updateConfig = (key: keyof SimulationConfig, value: number) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  const formatNumber = (num: number): string => {
    if (num === Infinity) return '∞';
    if (num === undefined || num === null || isNaN(num)) return '0';
    return num.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
  };

  const formatTime = (seconds: number): string => {
    if (!seconds || isNaN(seconds)) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getProgressPercentage = (): number => {
    if (!metrics || !metrics.totalRequests) return 0;
    return (metrics.completedRequests / metrics.totalRequests) * 100;
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-6xl mx-auto"
      >
        <h1 className="text-3xl font-bold text-center mb-2 text-gray-800">
          高并发报名压力仿真系统
        </h1>
        <p className="text-center text-gray-600 mb-8">
          模拟大量用户同时报名场景，测试系统性能
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">
                实时监控
              </h2>

              {metrics && (
                <div className="mb-6">
                  <div className="flex justify-between text-sm text-gray-600 mb-2">
                    <span>进度</span>
                    <span>
                      {formatNumber(metrics.completedRequests)} / {formatNumber(metrics.totalRequests)}
                    </span>
                  </div>
                  <div className="w-full h-4 bg-gray-200 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-blue-500 to-green-500 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${getProgressPercentage()}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                {[
                  {
                    label: '成功请求',
                    value: metrics 
                      ? formatNumber(metrics.completedRequests - metrics.failedRequests)
                      : '0',
                    color: 'text-green-600'
                  },
                  {
                    label: '失败请求',
                    value: metrics ? formatNumber(metrics.failedRequests) : '0',
                    color: 'text-red-600'
                  },
                  {
                    label: '成功率',
                    value: metrics ? `${formatNumber(metrics.successRate)}%` : '0%',
                    color: metrics && metrics.successRate >= 90 ? 'text-green-600' : 'text-yellow-600'
                  },
                  {
                    label: 'QPS',
                    value: metrics ? formatNumber(metrics.requestsPerSecond) : '0',
                    color: 'text-blue-600'
                  }
                ].map((stat, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-gray-50 rounded-xl p-4 text-center"
                  >
                    <p className="text-2xl font-bold" style={{ color: stat.color }}>
                      {stat.value}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">{stat.label}</p>
                  </motion.div>
                ))}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {[
                  { label: '平均响应时间', value: metrics ? `${formatNumber(metrics.averageResponseTime)}ms` : '-', unit: 'ms' },
                  { label: '最小响应时间', value: metrics ? `${formatNumber(metrics.minResponseTime === Infinity ? 0 : metrics.minResponseTime)}ms` : '-', unit: 'ms' },
                  { label: '最大响应时间', value: metrics ? `${formatNumber(metrics.maxResponseTime)}ms` : '-', unit: 'ms' },
                  { label: 'P95 响应时间', value: metrics ? `${formatNumber(metrics.p95ResponseTime)}ms` : '-', unit: 'ms' },
                  { label: 'P99 响应时间', value: metrics ? `${formatNumber(metrics.p99ResponseTime)}ms` : '-', unit: 'ms' },
                  { label: '当前并发数', value: metrics ? formatNumber(metrics.currentConcurrency) : '0', unit: '' }
                ].map((stat, index) => (
                  <div
                    key={index}
                    className="bg-gray-50 rounded-lg p-3"
                  >
                    <p className="text-xs text-gray-500">{stat.label}</p>
                    <p className="text-lg font-semibold text-gray-800">{stat.value}</p>
                  </div>
                ))}
              </div>

              {metrics && (
                <div className="mt-6 pt-6 border-t">
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <p className="text-xs text-gray-500">已运行时间</p>
                      <p className="text-lg font-semibold text-gray-800">
                        {formatTime(metrics.elapsedTime)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">预计剩余时间</p>
                      <p className="text-lg font-semibold text-gray-800">
                        {formatTime(metrics.remainingTime)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">峰值并发</p>
                      <p className="text-lg font-semibold text-blue-600">
                        {formatNumber(metrics.peakConcurrency)}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-3">
                运行日志
              </h2>
              <div className="bg-gray-900 rounded-lg p-4 h-48 overflow-y-auto font-mono text-sm">
                {logs.length === 0 ? (
                  <p className="text-gray-500">等待仿真开始...</p>
                ) : (
                  logs.map((log, index) => (
                    <p
                      key={index}
                      className={`${
                        log.includes('✅') || log.includes('🚀')
                          ? 'text-green-400'
                          : log.includes('❌')
                          ? 'text-red-400'
                          : log.includes('⏸️')
                          ? 'text-yellow-400'
                          : 'text-gray-300'
                      }`}
                    >
                      {log}
                    </p>
                  ))
                )}
                <div ref={logsEndRef} />
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">
                控制面板
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={startSimulation}
                  disabled={isRunning}
                  className={`py-3 rounded-lg font-semibold ${
                    isRunning
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-green-600 text-white hover:bg-green-700'
                  }`}
                >
                  {isRunning ? '运行中' : '▶️ 开始'}
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={stopSimulation}
                  disabled={!isRunning}
                  className={`py-3 rounded-lg font-semibold ${
                    !isRunning
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-red-600 text-white hover:bg-red-700'
                  }`}
                >
                  ⏹️ 停止
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={togglePause}
                  disabled={!isRunning}
                  className={`col-span-2 py-3 rounded-lg font-semibold ${
                    !isRunning
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : isPaused
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-yellow-500 text-white hover:bg-yellow-600'
                  }`}
                >
                  {isPaused ? '▶️ 继续' : '⏸️ 暂停'}
                </motion.button>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">
                仿真配置
              </h2>
              <div className="space-y-4">
                {[
                  { key: 'totalRequests' as const, label: '总请求数', min: 100, max: 100000, step: 100 },
                  { key: 'concurrentUsers' as const, label: '并发用户数', min: 1, max: 1000, step: 1 },
                  { key: 'rampUpSeconds' as const, label: '递增时间 (秒)', min: 0, max: 300, step: 5 },
                  { key: 'durationSeconds' as const, label: '持续时间 (秒)', min: 10, max: 3600, step: 10 },
                  { key: 'thinkTimeMin' as const, label: '最小思考时间 (ms)', min: 0, max: 5000, step: 100 },
                  { key: 'thinkTimeMax' as const, label: '最大思考时间 (ms)', min: 0, max: 10000, step: 100 }
                ].map((field) => (
                  <div key={field.key}>
                    <label className="flex justify-between text-sm font-medium text-gray-700 mb-1">
                      <span>{field.label}</span>
                      <span className="text-blue-600 font-mono">
                        {formatNumber(config[field.key])}
                      </span>
                    </label>
                    <input
                      type="range"
                      min={field.min}
                      max={field.max}
                      step={field.step}
                      value={config[field.key]}
                      onChange={(e) => updateConfig(field.key, parseInt(e.target.value))}
                      disabled={isRunning}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600 disabled:opacity-50"
                    />
                  </div>
                ))}
              </div>

              <div className="mt-6 pt-6 border-t">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  目标端点
                </label>
                <input
                  type="text"
                  value={config.targetEndpoint || ''}
                  onChange={(e) => setConfig(prev => ({ ...prev, targetEndpoint: e.target.value }))}
                  disabled={isRunning}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:border-blue-500 focus:outline-none disabled:bg-gray-100"
                  placeholder="/api/registration"
                />
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-blue-800 mb-2">
                ℹ️ 使用说明
              </h3>
              <ul className="text-xs text-blue-700 space-y-1">
                <li>• 配置参数后点击「开始」启动仿真</li>
                <li>• 递增时间控制用户逐步加入的速度</li>
                <li>• 思考时间模拟用户操作间隔</li>
                <li>• 可随时暂停或停止仿真</li>
              </ul>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
