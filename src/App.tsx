import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Activity, Ticket, HeatmapData, VerificationCode } from './types';
import { TicketFlow } from './components/TicketFlow';
import { VerificationScanner } from './components/VerificationScanner';
import { StressSimulationPanel } from './components/StressSimulationPanel';
import { HeatmapCanvas } from './components/HeatmapCanvas';
import { TicketCanvas } from './components/TicketCanvas';
import { verificationEngine } from './utils/offlineVerification';
import './App.css';

type PageType = 'home' | 'ticket-flow' | 'verification' | 'simulation' | 'heatmap' | 'ticket-detail';

const sampleEvent: Activity = {
  id: 'event-2024-football',
  name: '2024年度足球联赛 - 总决赛',
  description: '年度最精彩的足球赛事，不容错过！',
  type: 'sports',
  date: new Date('2024-12-25T19:00:00'),
  location: '国家体育场',
  maxAttendees: 50000,
  currentAttendees: 45230,
  tags: ['足球', '联赛', '总决赛'],
  tickets: [
    {
      id: 'ticket-standard-001',
      eventId: 'event-2024-football',
      eventName: '2024年度足球联赛 - 总决赛',
      ticketType: 'standard',
      price: 299,
      quantity: 4770,
      purchasedAt: new Date(),
      status: 'available'
    },
    {
      id: 'ticket-premium-001',
      eventId: 'event-2024-football',
      eventName: '2024年度足球联赛 - 总决赛',
      ticketType: 'premium',
      price: 599,
      quantity: 0,
      purchasedAt: new Date(),
      status: 'available'
    },
    {
      id: 'ticket-vip-001',
      eventId: 'event-2024-football',
      eventName: '2024年度足球联赛 - 总决赛',
      ticketType: 'vip',
      price: 1299,
      quantity: 230,
      purchasedAt: new Date(),
      status: 'available'
    }
  ]
};

const generateHeatmapData = (): HeatmapData[] => {
  const data: HeatmapData[] = [];
  const hotspots = [
    { x: 200, y: 150, label: '入口A' },
    { x: 600, y: 150, label: '入口B' },
    { x: 400, y: 300, label: '中心广场' },
    { x: 200, y: 450, label: '美食区' },
    { x: 600, y: 450, label: '周边商品区' },
    { x: 400, y: 500, label: '座位区' }
  ];

  hotspots.forEach((hotspot, index) => {
    const pointCount = 3 + Math.floor(Math.random() * 5);
    for (let i = 0; i < pointCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = Math.random() * 80;
      data.push({
        x: hotspot.x + Math.cos(angle) * distance,
        y: hotspot.y + Math.sin(angle) * distance,
        intensity: 30 + Math.random() * 70,
        label: `${hotspot.label}-${i + 1}`
      });
    }
  });

  return data;
};

const App = () => {
  const [currentPage, setCurrentPage] = useState<PageType>('home');
  const [purchasedTickets, setPurchasedTickets] = useState<Ticket[]>([]);
  const [verificationCodes, setVerificationCodes] = useState<VerificationCode[]>([]);
  const [heatmapData, setHeatmapData] = useState<HeatmapData[]>([]);
  const [currentViewingTicket, setCurrentViewingTicket] = useState<Ticket | null>(null);

  useEffect(() => {
    const initEngine = async () => {
      await verificationEngine.init('eventgo-secret-key-2024');
    };
    initEngine();
    
    setHeatmapData(generateHeatmapData());
  }, []);

  const handleTicketPurchase = async (tickets: Ticket[]) => {
    const updatedTickets = await Promise.all(
      tickets.map(async (ticket) => {
        const code = await verificationEngine.generateCode(
          ticket.id,
          ticket.eventId
        );
        
        setVerificationCodes(prev => [...prev, code]);
        
        return {
          ...ticket,
          verificationCode: code.code,
          status: 'purchased' as const
        };
      })
    );
    
    setPurchasedTickets(prev => [...prev, ...updatedTickets]);
    
    if (updatedTickets.length > 0) {
      setCurrentViewingTicket(updatedTickets[0]);
      setCurrentPage('ticket-detail');
    }
  };

  const handleVerificationComplete = (result: unknown) => {
    console.log('Verification result:', result);
  };

  const handleHeatmapPointClick = (data: HeatmapData) => {
    console.log('Clicked heatmap point:', data);
  };

  const navItems = [
    { key: 'home' as PageType, label: '首页', icon: '🏠' },
    { key: 'ticket-flow' as PageType, label: '票据流转', icon: '🎫' },
    { key: 'verification' as PageType, label: '核销验证', icon: '✅' },
    { key: 'simulation' as PageType, label: '压力仿真', icon: '⚡' },
    { key: 'heatmap' as PageType, label: '热力看板', icon: '🔥' }
  ];

  const pageVariants = {
    initial: { opacity: 0, x: 20 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 }
  };

  const renderHomePage = () => (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100"
    >
      <div className="max-w-6xl mx-auto px-8 py-16">
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <h1 className="text-5xl font-bold text-gray-800 mb-4">
            EventGo
          </h1>
          <p className="text-xl text-gray-600 mb-2">
            线下聚会报名与票务体验平台
          </p>
          <p className="text-sm text-gray-500">
            基于 React + TypeScript + Framer Motion 打造
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          {[
            {
              title: '参数化票据流转交互',
              description: '基于 Framer Motion 实现流畅的票据选择、流转动画效果，支持多票种、多状态管理',
              page: 'ticket-flow' as PageType,
              icon: '🎫',
              color: 'from-blue-500 to-blue-600'
            },
            {
              title: '离线验证码核销引擎',
              description: '基于 Web Crypto API 实现安全的验证码生成和验证，支持离线核销、数字签名保护',
              page: 'verification' as PageType,
              icon: '✅',
              color: 'from-green-500 to-green-600'
            },
            {
              title: '高并发报名压力仿真',
              description: '基于 Web Worker 实现后台线程仿真，模拟高并发报名场景，实时监控性能指标',
              page: 'simulation' as PageType,
              icon: '⚡',
              color: 'from-orange-500 to-orange-600'
            },
            {
              title: 'Canvas 活动热力分布',
              description: '自研 Canvas 热力图渲染引擎，支持实时数据更新、多配色方案、交互操作',
              page: 'heatmap' as PageType,
              icon: '🔥',
              color: 'from-red-500 to-red-600'
            }
          ].map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ scale: 1.02, y: -5 }}
              onClick={() => setCurrentPage(feature.page)}
              className="bg-white rounded-2xl shadow-lg p-6 cursor-pointer hover:shadow-xl transition-shadow"
            >
              <div className={`w-16 h-16 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center text-3xl mb-4`}>
                {feature.icon}
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">
                {feature.title}
              </h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                {feature.description}
              </p>
              <div className="mt-4 text-blue-600 text-sm font-medium flex items-center">
                查看演示
                <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="bg-white rounded-2xl shadow-lg p-8"
        >
          <h2 className="text-2xl font-bold text-gray-800 mb-6">技术栈</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { name: 'React 19', desc: 'UI 框架' },
              { name: 'TypeScript', desc: '类型安全' },
              { name: 'Vite', desc: '构建工具' },
              { name: 'Framer Motion', desc: '动画引擎' }
            ].map((tech, index) => (
              <div key={index} className="bg-gray-50 rounded-lg p-4 text-center">
                <p className="font-semibold text-gray-800">{tech.name}</p>
                <p className="text-xs text-gray-500">{tech.desc}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {purchasedTickets.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-8 bg-white rounded-2xl shadow-lg p-8"
          >
            <h2 className="text-2xl font-bold text-gray-800 mb-6">
              已购买票据 ({purchasedTickets.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {purchasedTickets.map((ticket, index) => (
                <motion.div
                  key={ticket.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4"
                >
                  <p className="font-semibold text-gray-800 capitalize">
                    {ticket.ticketType}
                  </p>
                  <p className="text-sm text-gray-600">¥{ticket.price}</p>
                  {ticket.verificationCode && (
                    <p className="mt-2 font-mono text-blue-600 font-bold">
                      验证码: {ticket.verificationCode}
                    </p>
                  )}
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-lg sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="flex items-center gap-2 cursor-pointer"
              onClick={() => setCurrentPage('home')}
            >
              <span className="text-2xl">🎫</span>
              <span className="text-xl font-bold text-gray-800">EventGo</span>
            </motion.div>

            <div className="flex items-center gap-1">
              {navItems.map((item) => (
                <motion.button
                  key={item.key}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setCurrentPage(item.key)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    currentPage === item.key
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <span className="mr-1">{item.icon}</span>
                  {item.label}
                </motion.button>
              ))}
            </div>
          </div>
        </div>
      </nav>

      <AnimatePresence mode="wait">
        {currentPage === 'home' && (
          <div key="home">{renderHomePage()}</div>
        )}

        {currentPage === 'ticket-flow' && (
          <motion.div
            key="ticket-flow"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <TicketFlow
              event={sampleEvent}
              onPurchase={handleTicketPurchase}
            />
          </motion.div>
        )}

        {currentPage === 'verification' && (
          <motion.div
            key="verification"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <VerificationScanner
              storedCodes={verificationCodes}
              onVerificationComplete={handleVerificationComplete}
            />
          </motion.div>
        )}

        {currentPage === 'simulation' && (
          <motion.div
            key="simulation"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <StressSimulationPanel />
          </motion.div>
        )}

        {currentPage === 'heatmap' && (
          <motion.div
            key="heatmap"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <HeatmapCanvas
              data={heatmapData}
              width={800}
              height={600}
              title="活动现场热力分布"
              onDataPointClick={handleHeatmapPointClick}
            />
          </motion.div>
        )}

        {currentPage === 'ticket-detail' && currentViewingTicket && (
          <motion.div
            key="ticket-detail"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <TicketCanvas
              ticket={currentViewingTicket}
              eventName={sampleEvent.name}
              eventDate={sampleEvent.date.toLocaleDateString('zh-CN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
              eventLocation={sampleEvent.location}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default App;
