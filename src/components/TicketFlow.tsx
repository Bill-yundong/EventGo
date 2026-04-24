import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Ticket, Activity, TicketFlowState } from '../types';

interface TicketFlowProps {
  event: Activity;
  onPurchase: (tickets: Ticket[]) => void;
}

const ticketCardVariants = {
  available: {
    scale: 1,
    opacity: 1,
    rotate: 0,
    transition: { type: 'spring', stiffness: 300, damping: 20 }
  },
  selected: {
    scale: 1.05,
    opacity: 1,
    rotate: -2,
    boxShadow: '0 20px 40px rgba(0,0,0,0.3)',
    transition: { type: 'spring', stiffness: 300, damping: 20 }
  },
  in_transit: {
    scale: 0.9,
    opacity: 0.7,
    x: 100,
    rotate: 10,
    transition: { duration: 0.5, ease: 'easeInOut' }
  },
  purchased: {
    scale: 0.8,
    opacity: 0,
    x: 200,
    rotate: 15,
    transition: { duration: 0.3, ease: 'easeIn' }
  }
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const ticketTypeColors = {
  standard: { bg: '#3B82F6', text: '#FFFFFF', accent: '#1D4ED8' },
  premium: { bg: '#10B981', text: '#FFFFFF', accent: '#059669' },
  vip: { bg: '#F59E0B', text: '#FFFFFF', accent: '#D97706' }
};

export const TicketFlow = ({ event, onPurchase }: TicketFlowProps) => {
  const [state, setState] = useState<TicketFlowState>({
    phase: 'selection',
    selectedTickets: [],
    progress: 0
  });
  const [animatingTicket, setAnimatingTicket] = useState<string | null>(null);

  const toggleTicket = (ticket: Ticket) => {
    if (animatingTicket) return;

    const isSelected = state.selectedTickets.some(t => t.id === ticket.id);
    
    if (!isSelected) {
      setAnimatingTicket(ticket.id);
      setState(prev => ({
        ...prev,
        selectedTickets: [...prev.selectedTickets, { ...ticket, status: 'in_transit' }]
      }));
      
      setTimeout(() => {
        setState(prev => ({
          ...prev,
          selectedTickets: prev.selectedTickets.map(t =>
            t.id === ticket.id ? { ...t, status: 'selected' } : t
          )
        }));
        setAnimatingTicket(null);
      }, 500);
    } else {
      setAnimatingTicket(ticket.id);
      setState(prev => ({
        ...prev,
        selectedTickets: prev.selectedTickets.map(t =>
          t.id === ticket.id ? { ...t, status: 'in_transit' } : t
        )
      }));
      
      setTimeout(() => {
        setState(prev => ({
          ...prev,
          selectedTickets: prev.selectedTickets.filter(t => t.id !== ticket.id)
        }));
        setAnimatingTicket(null);
      }, 500);
    }
  };

  const proceedToCheckout = () => {
    setState(prev => ({ ...prev, phase: 'checkout', progress: 33 }));
  };

  const confirmPurchase = () => {
    setState(prev => ({ ...prev, phase: 'confirmation', progress: 66 }));
    
    state.selectedTickets.forEach((ticket, index) => {
      setTimeout(() => {
        setAnimatingTicket(ticket.id);
      }, index * 200);
    });
    
    setTimeout(() => {
      setState(prev => ({ ...prev, phase: 'verification', progress: 100 }));
      onPurchase(state.selectedTickets);
    }, state.selectedTickets.length * 200 + 500);
  };

  const renderTicketCard = (ticket: Ticket, isInFlow: boolean = false) => {
    const colors = ticketTypeColors[ticket.ticketType];
    const isSelected = state.selectedTickets.some(t => t.id === ticket.id);
    const isAnimating = animatingTicket === ticket.id;
    const currentStatus = isAnimating ? 'in_transit' : (isSelected ? 'selected' : 'available');

    return (
      <motion.div
        key={ticket.id}
        variants={ticketCardVariants}
        initial="available"
        animate={currentStatus}
        whileHover="selected"
        onClick={() => !isInFlow && toggleTicket(ticket)}
        className="relative cursor-pointer select-none"
        style={{ width: '280px' }}
      >
        <div
          className="rounded-2xl overflow-hidden shadow-lg"
          style={{ backgroundColor: colors.bg }}
        >
          <div className="p-6" style={{ color: colors.text }}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-bold capitalize">{ticket.ticketType}</h3>
                <p className="text-sm opacity-80">{event.name}</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold">¥{ticket.price}</p>
                <p className="text-xs opacity-80">/张</p>
              </div>
            </div>
            
            <div className="border-t border-white/20 pt-4 mt-4">
              <div className="flex justify-between text-sm">
                <span>可用数量</span>
                <span className="font-bold">{ticket.quantity}</span>
              </div>
            </div>

            {isSelected && !isAnimating && (
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="absolute top-4 right-4"
              >
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: colors.accent }}
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              </motion.div>
            )}
          </div>

          <div
            className="flex justify-between px-6 py-3"
            style={{ backgroundColor: colors.accent }}
          >
            <div className="w-4 h-4 rounded-full bg-white/10" />
            <div className="w-4 h-4 rounded-full bg-white/10" />
          </div>
        </div>
      </motion.div>
    );
  };

  const renderProgressBar = () => {
    const phases = [
      { key: 'selection', label: '选择票种' },
      { key: 'checkout', label: '确认信息' },
      { key: 'verification', label: '购买完成' }
    ];

    return (
      <div className="w-full max-w-2xl mx-auto mb-8">
        <div className="flex items-center justify-between">
          {phases.map((phase, index) => (
            <div key={phase.key} className="flex items-center">
              <motion.div
                className="relative"
                initial={false}
                animate={{
                  backgroundColor: state.phase === phase.key ? '#3B82F6' : 
                                   phases.findIndex(p => p.key === state.phase) > index ? '#10B981' : '#E5E7EB'
                }}
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontWeight: 'bold',
                  zIndex: 2
                }}
              >
                {index + 1}
              </motion.div>
              
              <p className="mt-2 text-sm font-medium" style={{ textAlign: 'center' }}>
                {phase.label}
              </p>
              
              {index < phases.length - 1 && (
                <motion.div
                  className="h-1 flex-1 mx-4"
                  initial={false}
                  animate={{
                    backgroundColor: phases.findIndex(p => p.key === state.phase) > index ? '#10B981' : '#E5E7EB'
                  }}
                  style={{ minWidth: '60px' }}
                />
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <motion.h1
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-3xl font-bold text-center mb-8 text-gray-800"
      >
        {event.name}
      </motion.h1>

      {renderProgressBar()}

      <AnimatePresence mode="wait">
        {state.phase === 'selection' && (
          <motion.div
            key="selection"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            exit={{ opacity: 0, x: -100 }}
            className="max-w-6xl mx-auto"
          >
            <h2 className="text-xl font-semibold mb-6 text-gray-700">选择票种</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              {event.tickets.map(ticket => renderTicketCard(ticket))}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="fixed bottom-0 left-0 right-0 bg-white shadow-lg p-6"
            >
              <div className="max-w-6xl mx-auto flex items-center justify-between">
                <div>
                  <p className="text-gray-600">已选择 <span className="font-bold text-blue-600">{state.selectedTickets.length}</span> 张票</p>
                  <p className="text-2xl font-bold text-gray-800">
                    总计: ¥{state.selectedTickets.reduce((sum, t) => sum + t.price, 0)}
                  </p>
                </div>
                
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  disabled={state.selectedTickets.length === 0}
                  onClick={proceedToCheckout}
                  className={`px-8 py-3 rounded-lg font-semibold text-white ${
                    state.selectedTickets.length === 0
                      ? 'bg-gray-400 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  下一步
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {state.phase === 'checkout' && (
          <motion.div
            key="checkout"
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100 }}
            className="max-w-2xl mx-auto bg-white rounded-2xl shadow-lg p-8"
          >
            <h2 className="text-xl font-semibold mb-6 text-gray-700">确认订单</h2>
            
            <div className="space-y-4 mb-8">
              {state.selectedTickets.map((ticket, index) => (
                <motion.div
                  key={ticket.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                >
                  <div>
                    <p className="font-semibold capitalize">{ticket.ticketType}</p>
                    <p className="text-sm text-gray-600">{event.name}</p>
                  </div>
                  <p className="text-xl font-bold text-gray-800">¥{ticket.price}</p>
                </motion.div>
              ))}
            </div>

            <div className="border-t pt-6 mb-6">
              <div className="flex justify-between items-center">
                <p className="text-xl font-semibold">总计</p>
                <p className="text-3xl font-bold text-blue-600">
                  ¥{state.selectedTickets.reduce((sum, t) => sum + t.price, 0)}
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setState(prev => ({ ...prev, phase: 'selection', progress: 0 }))}
                className="flex-1 px-6 py-3 rounded-lg font-semibold border-2 border-gray-300 text-gray-700 hover:border-gray-400"
              >
                返回修改
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={confirmPurchase}
                className="flex-1 px-6 py-3 rounded-lg font-semibold bg-green-600 text-white hover:bg-green-700"
              >
                确认购买
              </motion.button>
            </div>
          </motion.div>
        )}

        {state.phase === 'verification' && (
          <motion.div
            key="verification"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-2xl mx-auto text-center"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', damping: 10 }}
              className="w-24 h-24 mx-auto mb-6 bg-green-500 rounded-full flex items-center justify-center"
            >
              <svg className="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            </motion.div>

            <h2 className="text-2xl font-bold text-gray-800 mb-4">购买成功！</h2>
            <p className="text-gray-600 mb-8">
              您的票据已准备好，验证码将用于现场核销
            </p>

            <div className="space-y-4">
              {state.selectedTickets.map((ticket, index) => (
                <motion.div
                  key={ticket.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.2 }}
                  className="bg-white rounded-xl shadow-lg p-6 text-left"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-lg capitalize">{ticket.ticketType}</h3>
                      <p className="text-sm text-gray-600">票号: {ticket.id}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-500">验证码</p>
                      <p className="font-mono font-bold text-xl text-blue-600">
                        {ticket.verificationCode || 'GENERATING...'}
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
