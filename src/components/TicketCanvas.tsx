import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Ticket } from '../types';
import { 
  ticketGenerator, 
  TicketInfo,
  GeneratedTicket 
} from '../utils/ticketCanvasGenerator';
import { 
  serialNumberGenerator,
  SerialNumber 
} from '../utils/serialNumberGenerator';
import { verificationEngine } from '../utils/offlineVerification';

interface TicketCanvasProps {
  ticket: Ticket;
  eventName: string;
  eventDate: string;
  eventLocation: string;
  attendeeName?: string;
  seatNumber?: string;
  gate?: string;
  onDownload?: (ticket: GeneratedTicket) => void;
  showAnimation?: boolean;
}

export const TicketCanvas = ({
  ticket,
  eventName,
  eventDate,
  eventLocation,
  attendeeName,
  seatNumber,
  gate,
  onDownload,
  showAnimation = true
}: TicketCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [generatedTicket, setGeneratedTicket] = useState<GeneratedTicket | null>(null);
  const [serialNumber, setSerialNumber] = useState<SerialNumber | null>(null);
  const [isGenerating, setIsGenerating] = useState(true);
  const [showSuccess, setShowSuccess] = useState(false);
  const animationFrameRef = useRef<number | null>(null);
  const animationOffsetRef = useRef(0);

  useEffect(() => {
    const generateTicket = async () => {
      setIsGenerating(true);

      await serialNumberGenerator.init();
      const serial = await serialNumberGenerator.generate({
        length: 8,
        format: 'alphanumeric',
        includeChecksum: true,
        groupSize: 4,
        separator: '-'
      });

      setSerialNumber(serial);

      await verificationEngine.init('eventgo-secret-key-2024');
      const verificationCode = await verificationEngine.generateCode(
        ticket.id,
        ticket.eventId,
        { length: 6, format: 'numeric' }
      );

      const ticketInfo: TicketInfo = {
        ticketId: ticket.id,
        eventName,
        eventDate,
        eventLocation,
        ticketType: ticket.ticketType,
        price: ticket.price,
        attendeeName,
        verificationCode: serial.serial,
        purchaseDate: new Date().toLocaleDateString('zh-CN'),
        seatNumber,
        gate
      };

      const newTicket = ticketGenerator.generateTicket(ticketInfo, false);
      setGeneratedTicket(newTicket);
      setIsGenerating(false);
      setShowSuccess(true);

      setTimeout(() => setShowSuccess(false), 2000);
    };

    generateTicket();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [ticket, eventName, eventDate, eventLocation, attendeeName, seatNumber, gate]);

  const animateTicket = useCallback(() => {
    if (!generatedTicket) return;

    const ticketInfo: TicketInfo = {
      ticketId: ticket.id,
      eventName,
      eventDate,
      eventLocation,
      ticketType: ticket.ticketType,
      price: ticket.price,
      attendeeName,
      verificationCode: serialNumber?.serial || '',
      purchaseDate: new Date().toLocaleDateString('zh-CN'),
      seatNumber,
      gate
    };

    animationOffsetRef.current += 0.5;
    const animatedTicket = ticketGenerator.generateTicket(ticketInfo, true);
    setGeneratedTicket(animatedTicket);

    if (showAnimation) {
      animationFrameRef.current = requestAnimationFrame(animateTicket);
    }
  }, [generatedTicket, ticket, eventName, eventDate, eventLocation, attendeeName, seatNumber, gate, serialNumber, showAnimation]);

  useEffect(() => {
    if (showAnimation && generatedTicket && !isGenerating) {
      animationFrameRef.current = requestAnimationFrame(animateTicket);
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [showAnimation, generatedTicket, isGenerating, animateTicket]);

  const handleDownload = () => {
    if (generatedTicket && onDownload) {
      onDownload(generatedTicket);
    } else if (generatedTicket) {
      ticketGenerator.downloadTicket(
        generatedTicket, 
        `ticket-${ticket.ticketType}-${ticket.id.slice(-6)}.png`
      );
    }
  };

  const ticketTypeLabels: Record<string, string> = {
    standard: '标准票',
    premium: '高级票',
    vip: 'VIP票'
  };

  const ticketTypeColors: Record<string, string> = {
    standard: 'from-blue-500 to-blue-600',
    premium: 'from-green-500 to-green-600',
    vip: 'from-amber-500 to-amber-600'
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-100 to-gray-200 p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl mx-auto"
      >
        <div className="text-center mb-8">
          <motion.h1
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-3xl font-bold text-gray-800 mb-2"
          >
            购票成功！
          </motion.h1>
          <p className="text-gray-600">
            您的票据已生成，下方是带有唯一核销序列号的电子票据
          </p>
        </div>

        <AnimatePresence>
          {showSuccess && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="fixed top-4 right-4 z-50 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              <span className="font-medium">票据已生成！</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${ticketTypeColors[ticket.ticketType]} flex items-center justify-center`}>
                <span className="text-2xl">🎫</span>
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-800">
                  {ticketTypeLabels[ticket.ticketType]}
                </h2>
                <p className="text-sm text-gray-500">¥{ticket.price}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleDownload}
                disabled={!generatedTicket || isGenerating}
                className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 ${
                  generatedTicket && !isGenerating
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                下载票据
              </motion.button>
            </div>
          </div>

          <div 
            ref={containerRef}
            className="relative bg-gray-100 rounded-xl p-4 overflow-hidden"
          >
            {isGenerating ? (
              <div className="flex flex-col items-center justify-center py-16">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full mb-4"
                />
                <p className="text-gray-600 font-medium">正在生成您的票据...</p>
                <p className="text-sm text-gray-500 mt-1">
                  这可能需要几秒钟
                </p>
              </div>
            ) : generatedTicket ? (
              <div className="flex justify-center">
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5 }}
                  className="relative"
                >
                  <img
                    src={generatedTicket.dataUrl}
                    alt="电子票据"
                    className="rounded-lg shadow-2xl max-w-full"
                    style={{ 
                      maxHeight: '500px',
                      imageRendering: 'auto'
                    }}
                  />
                  
                  {showAnimation && (
                    <div className="absolute inset-0 pointer-events-none">
                      <motion.div
                        animate={{
                          opacity: [0, 0.3, 0],
                        }}
                        transition={{
                          duration: 2,
                          repeat: Infinity,
                          ease: 'easeInOut'
                        }}
                        className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent"
                        style={{
                          backgroundSize: '200% 100%',
                          animation: 'shimmer 2s infinite'
                        }}
                      />
                    </div>
                  )}
                </motion.div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
              <span className="text-xl">🔢</span>
              唯一核销序列号
            </h3>
            
            {serialNumber && (
              <div className="space-y-3">
                <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg p-4 text-center">
                  <p className="text-3xl font-mono font-bold text-blue-600 tracking-wider">
                    {serialNumber.formatted}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    此序列号是您的唯一标识，用于现场核销
                  </p>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-gray-50 rounded-lg p-3">
                    <p className="text-xs text-gray-500">生成时间</p>
                    <p className="text-sm font-medium text-gray-800">
                      {new Date(serialNumber.timestamp).toLocaleString('zh-CN')}
                    </p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <p className="text-xs text-gray-500">校验码</p>
                    <p className="text-sm font-mono font-medium text-green-600">
                      {serialNumber.checksum}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
              <span className="text-xl">ℹ️</span>
              票据详情
            </h3>
            
            <div className="space-y-3">
              {[
                { label: '活动名称', value: eventName },
                { label: '活动日期', value: eventDate },
                { label: '活动地点', value: eventLocation },
                { label: '票种', value: ticketTypeLabels[ticket.ticketType] },
                { label: '价格', value: `¥${ticket.price}` },
                { label: '票号', value: ticket.id },
                ...(seatNumber ? [{ label: '座位号', value: seatNumber }] : []),
                ...(gate ? [{ label: '入口', value: gate }] : []),
                ...(attendeeName ? [{ label: '持票人', value: attendeeName }] : [])
              ].map((item, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0"
                >
                  <span className="text-sm text-gray-500">{item.label}</span>
                  <span className="text-sm font-medium text-gray-800">{item.value}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 bg-amber-50 border border-amber-200 rounded-xl p-4">
          <h4 className="font-medium text-amber-800 mb-2 flex items-center gap-2">
            <span>⚠️</span>
            重要提示
          </h4>
          <ul className="text-sm text-amber-700 space-y-1">
            <li>• 请妥善保管您的电子票据和唯一核销序列号</li>
            <li>• 现场核销时需要出示此票据或提供序列号</li>
            <li>• 每个序列号只能使用一次，请勿转让给他人</li>
            <li>• 建议您下载并保存票据图片到本地</li>
          </ul>
        </div>
      </motion.div>

      <style>{`
        @keyframes shimmer {
          0% {
            background-position: -200% 0;
          }
          100% {
            background-position: 200% 0;
          }
        }
      `}</style>
    </div>
  );
};

export default TicketCanvas;
