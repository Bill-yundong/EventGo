export interface SimulationRequest {
  id: string;
  userId: string;
  ticketId: string;
  eventId: string;
  timestamp: number;
  priority: number;
  headers: Record<string, string>;
}

export interface SimulationResponse {
  requestId: string;
  success: boolean;
  statusCode: number;
  responseTime: number;
  timestamp: number;
  error?: string;
  data?: unknown;
}

export interface SimulationConfig {
  totalRequests: number;
  concurrentUsers: number;
  rampUpSeconds: number;
  durationSeconds: number;
  thinkTimeMin: number;
  thinkTimeMax: number;
  targetEndpoint?: string;
}

export interface SimulationMetrics {
  totalRequests: number;
  completedRequests: number;
  failedRequests: number;
  successRate: number;
  averageResponseTime: number;
  minResponseTime: number;
  maxResponseTime: number;
  p95ResponseTime: number;
  p99ResponseTime: number;
  requestsPerSecond: number;
  currentConcurrency: number;
  peakConcurrency: number;
  elapsedTime: number;
  remainingTime: number;
  bytesSent: number;
  bytesReceived: number;
}

export interface WorkerMessage {
  type: 'start' | 'stop' | 'pause' | 'resume' | 'config' | 'metrics' | 'progress' | 'complete' | 'error';
  data?: unknown;
}

const DEFAULT_CONFIG: SimulationConfig = {
  totalRequests: 1000,
  concurrentUsers: 50,
  rampUpSeconds: 30,
  durationSeconds: 120,
  thinkTimeMin: 500,
  thinkTimeMax: 2000,
  targetEndpoint: '/api/registration'
};

class RegistrationSimulator {
  private config: SimulationConfig = DEFAULT_CONFIG;
  private metrics: SimulationMetrics;
  private responses: SimulationResponse[] = [];
  private isRunning: boolean = false;
  private isPaused: boolean = false;
  private startTime: number = 0;
  private requestIdCounter: number = 0;
  private activeWorkers: Map<string, Promise<void>> = new Map();
  private updateCallback: ((metrics: SimulationMetrics) => void) | null = null;

  constructor() {
    this.metrics = this.initializeMetrics();
  }

  private initializeMetrics(): SimulationMetrics {
    return {
      totalRequests: 0,
      completedRequests: 0,
      failedRequests: 0,
      successRate: 0,
      averageResponseTime: 0,
      minResponseTime: Infinity,
      maxResponseTime: 0,
      p95ResponseTime: 0,
      p99ResponseTime: 0,
      requestsPerSecond: 0,
      currentConcurrency: 0,
      peakConcurrency: 0,
      elapsedTime: 0,
      remainingTime: 0,
      bytesSent: 0,
      bytesReceived: 0
    };
  }

  configure(config: Partial<SimulationConfig>): void {
    this.config = { ...this.config, ...config };
  }

  setUpdateCallback(callback: (metrics: SimulationMetrics) => void): void {
    this.updateCallback = callback;
  }

  async start(): Promise<SimulationMetrics> {
    if (this.isRunning) {
      throw new Error('Simulation is already running');
    }

    this.isRunning = true;
    this.isPaused = false;
    this.responses = [];
    this.metrics = this.initializeMetrics();
    this.metrics.totalRequests = this.config.totalRequests;
    this.startTime = performance.now();

    const concurrentUsers = this.config.concurrentUsers;
    const rampUpInterval = this.config.rampUpSeconds / concurrentUsers * 1000;
    
    const workerPromises: Promise<void>[] = [];

    for (let i = 0; i < concurrentUsers; i++) {
      if (!this.isRunning) break;

      const delay = i * rampUpInterval;
      
      const workerPromise = new Promise<void>((resolve) => {
        setTimeout(async () => {
          if (!this.isRunning) {
            resolve();
            return;
          }

          const workerId = `worker-${i}`;
          await this.runWorker(workerId);
          resolve();
        }, delay);
      });

      workerPromises.push(workerPromise);
    }

    await Promise.all(workerPromises);
    
    this.isRunning = false;
    this.calculateFinalMetrics();
    
    return this.metrics;
  }

  stop(): void {
    this.isRunning = false;
  }

  pause(): void {
    this.isPaused = true;
  }

  resume(): void {
    this.isPaused = false;
  }

  getMetrics(): SimulationMetrics {
    return { ...this.metrics };
  }

  getResponses(): SimulationResponse[] {
    return [...this.responses];
  }

  private async runWorker(workerId: string): Promise<void> {
    const requestsPerWorker = Math.ceil(
      this.config.totalRequests / this.config.concurrentUsers
    );

    for (let i = 0; i < requestsPerWorker; i++) {
      if (!this.isRunning) break;

      while (this.isPaused && this.isRunning) {
        await this.sleep(100);
      }

      if (!this.isRunning) break;

      const thinkTime = this.randomBetween(
        this.config.thinkTimeMin,
        this.config.thinkTimeMax
      );
      
      await this.sleep(thinkTime);

      const request = this.createRequest(workerId);
      const response = await this.simulateRequest(request);

      this.responses.push(response);
      this.updateMetrics(response);
      
      if (this.updateCallback) {
        this.updateCallback(this.metrics);
      }
    }
  }

  private createRequest(workerId: string): SimulationRequest {
    const ticketTypes = ['standard', 'premium', 'vip'];
    const randomType = ticketTypes[Math.floor(Math.random() * ticketTypes.length)];

    return {
      id: `req-${++this.requestIdCounter}`,
      userId: `${workerId}-user-${Math.floor(Math.random() * 10000)}`,
      ticketId: `${randomType}-${Math.floor(Math.random() * 100)}`,
      eventId: 'event-2024',
      timestamp: Date.now(),
      priority: Math.floor(Math.random() * 10),
      headers: {
        'Content-Type': 'application/json',
        'X-Request-ID': `req-${this.requestIdCounter}`,
        'X-User-Agent': `SimulationWorker/${workerId}`
      }
    };
  }

  private async simulateRequest(request: SimulationRequest): Promise<SimulationResponse> {
    const startTime = performance.now();
    
    const baseResponseTime = this.randomBetween(50, 200);
    const concurrencyFactor = this.metrics.currentConcurrency / this.config.concurrentUsers;
    const networkJitter = this.randomBetween(-10, 20);
    
    const actualResponseTime = baseResponseTime + (concurrencyFactor * 100) + networkJitter;
    
    const successProbability = 0.95 - (concurrencyFactor * 0.1);
    const isSuccess = Math.random() < successProbability;

    await this.sleep(Math.max(10, actualResponseTime));

    const endTime = performance.now();
    const responseTime = endTime - startTime;

    return {
      requestId: request.id,
      success: isSuccess,
      statusCode: isSuccess ? 200 : (Math.random() > 0.5 ? 500 : 429),
      responseTime,
      timestamp: Date.now(),
      error: isSuccess ? undefined : this.getRandomError(),
      data: isSuccess ? {
        registrationId: `reg-${Math.floor(Math.random() * 100000)}`,
        ticketNumber: `TK-${Date.now()}`
      } : undefined
    };
  }

  private getRandomError(): string {
    const errors = [
      'Rate limit exceeded',
      'Server timeout',
      'Database connection error',
      'Ticket already sold out',
      'Invalid request parameters',
      'Authentication failed'
    ];
    return errors[Math.floor(Math.random() * errors.length)];
  }

  private updateMetrics(response: SimulationResponse): void {
    this.metrics.completedRequests++;
    this.metrics.currentConcurrency++;
    
    if (this.metrics.currentConcurrency > this.metrics.peakConcurrency) {
      this.metrics.peakConcurrency = this.metrics.currentConcurrency;
    }

    if (!response.success) {
      this.metrics.failedRequests++;
    }

    if (response.responseTime < this.metrics.minResponseTime) {
      this.metrics.minResponseTime = response.responseTime;
    }
    if (response.responseTime > this.metrics.maxResponseTime) {
      this.metrics.maxResponseTime = response.responseTime;
    }

    const totalTime = this.responses.reduce((sum, r) => sum + r.responseTime, 0);
    this.metrics.averageResponseTime = totalTime / this.responses.length;

    const elapsedSeconds = (performance.now() - this.startTime) / 1000;
    this.metrics.requestsPerSecond = this.metrics.completedRequests / elapsedSeconds;
    this.metrics.elapsedTime = elapsedSeconds;

    const totalCompleted = this.metrics.completedRequests;
    const totalExpected = this.config.totalRequests;
    this.metrics.remainingTime = 
      (elapsedSeconds / totalCompleted) * (totalExpected - totalCompleted);

    this.metrics.successRate = 
      totalCompleted > 0 
        ? ((totalCompleted - this.metrics.failedRequests) / totalCompleted) * 100 
        : 0;

    this.metrics.bytesSent += Math.random() * 1000 + 500;
    this.metrics.bytesReceived += Math.random() * 2000 + 1000;

    setTimeout(() => {
      if (this.metrics.currentConcurrency > 0) {
        this.metrics.currentConcurrency--;
      }
    }, 100);
  }

  private calculateFinalMetrics(): void {
    const responseTimes = this.responses.map(r => r.responseTime).sort((a, b) => a - b);
    
    if (responseTimes.length > 0) {
      const p95Index = Math.floor(responseTimes.length * 0.95);
      const p99Index = Math.floor(responseTimes.length * 0.99);
      
      this.metrics.p95ResponseTime = responseTimes[p95Index] || responseTimes[responseTimes.length - 1];
      this.metrics.p99ResponseTime = responseTimes[p99Index] || responseTimes[responseTimes.length - 1];
      
      this.metrics.minResponseTime = responseTimes[0];
      this.metrics.maxResponseTime = responseTimes[responseTimes.length - 1];
    }
  }

  private randomBetween(min: number, max: number): number {
    return Math.random() * (max - min) + min;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

const simulator = new RegistrationSimulator();

self.onmessage = async (event: MessageEvent<WorkerMessage>) => {
  const { type, data } = event.data;

  try {
    switch (type) {
      case 'config':
        simulator.configure(data as Partial<SimulationConfig>);
        self.postMessage({ type: 'config', data: { success: true } });
        break;

      case 'start':
        simulator.setUpdateCallback((metrics) => {
          self.postMessage({ type: 'progress', data: metrics });
        });
        
        const finalMetrics = await simulator.start();
        self.postMessage({ type: 'complete', data: finalMetrics });
        break;

      case 'stop':
        simulator.stop();
        self.postMessage({ type: 'stop', data: { success: true } });
        break;

      case 'pause':
        simulator.pause();
        self.postMessage({ type: 'pause', data: { success: true } });
        break;

      case 'resume':
        simulator.resume();
        self.postMessage({ type: 'resume', data: { success: true } });
        break;

      case 'metrics':
        self.postMessage({ type: 'metrics', data: simulator.getMetrics() });
        break;

      default:
        self.postMessage({ type: 'error', data: { message: `Unknown message type: ${type}` } });
    }
  } catch (error) {
    self.postMessage({ 
      type: 'error', 
      data: { message: error instanceof Error ? error.message : 'Unknown error' } 
    });
  }
};

export { RegistrationSimulator, simulator };
