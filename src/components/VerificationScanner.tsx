import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  verificationEngine, 
  VerificationCode, 
  VerificationResult 
} from '../utils/offlineVerification';

interface VerificationScannerProps {
  onVerificationComplete?: (result: VerificationResult) => void;
  onCodeVerified?: (code: VerificationCode) => void;
  storedCodes: VerificationCode[];
}

export const VerificationScanner = ({ 
  onVerificationComplete, 
  onCodeVerified,
  storedCodes 
}: VerificationScannerProps) => {
  const [inputCode, setInputCode] = useState('');
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const initEngine = async () => {
      await verificationEngine.init('eventgo-secret-key-2024');
    };
    initEngine();
  }, []);

  const handleVerify = async () => {
    if (!inputCode.trim()) return;

    setScanning(true);
    setResult(null);

    await new Promise(resolve => setTimeout(resolve, 800));

    const foundCode = storedCodes.find(c => c.code === inputCode.toUpperCase());
    
    let verificationResult: VerificationResult;
    
    if (!foundCode) {
      verificationResult = {
        valid: false,
        error: 'Code not found',
        timestamp: new Date()
      };
    } else {
      verificationResult = await verificationEngine.verifyCode(
        inputCode.toUpperCase(),
        foundCode.ticketId,
        foundCode.eventId,
        foundCode
      );

      if (verificationResult.valid && onCodeVerified) {
        const usedCode = await verificationEngine.markAsUsed(foundCode);
        onCodeVerified(usedCode);
      }
    }

    setResult(verificationResult);
    setScanning(false);
    
    if (onVerificationComplete) {
      onVerificationComplete(verificationResult);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleVerify();
    }
  };

  const clearResult = () => {
    setResult(null);
    setInputCode('');
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl mx-auto"
      >
        <h1 className="text-3xl font-bold text-center mb-2 text-gray-800">
          验证码核销
        </h1>
        <p className="text-center text-gray-600 mb-8">
          输入验证码或扫描二维码进行现场核销
        </p>

        <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              输入验证码
            </label>
            <div className="flex gap-3">
              <input
                type="text"
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="例如: ABC12345"
                className="flex-1 px-4 py-3 border-2 border-gray-300 rounded-lg text-center text-2xl font-mono tracking-widest focus:border-blue-500 focus:outline-none uppercase"
                maxLength={8}
              />
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleVerify}
                disabled={scanning || !inputCode.trim()}
                className={`px-6 py-3 rounded-lg font-semibold text-white ${
                  scanning || !inputCode.trim()
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {scanning ? '验证中...' : '验证'}
              </motion.button>
            </div>
          </div>

          <div className="flex items-center gap-4 mb-6">
            <div className="flex-1 h-px bg-gray-300" />
            <span className="text-gray-500 text-sm">或</span>
            <div className="flex-1 h-px bg-gray-300" />
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowCamera(!showCamera)}
            className="w-full py-4 border-2 border-dashed border-gray-400 rounded-lg text-gray-600 hover:border-blue-500 hover:text-blue-600 transition-colors"
          >
            <div className="flex items-center justify-center gap-2">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span className="font-medium">
                {showCamera ? '关闭相机' : '打开相机扫描二维码'}
              </span>
            </div>
          </motion.button>

          <AnimatePresence>
            {showCamera && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4 overflow-hidden"
              >
                <div className="relative rounded-lg overflow-hidden bg-black" style={{ aspectRatio: '4/3' }}>
                  <div className="absolute inset-0 flex items-center justify-center text-white">
                    <p>相机功能需要在实际环境中实现</p>
                  </div>
                  <div className="absolute inset-0 border-4 border-blue-500 rounded-lg opacity-50" />
                  <div className="absolute top-1/2 left-0 right-0 h-1 bg-blue-500 opacity-75 transform -translate-y-1/2 animate-pulse" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              className={`rounded-2xl shadow-lg p-6 ${
                result.valid
                  ? 'bg-green-50 border-2 border-green-200'
                  : 'bg-red-50 border-2 border-red-200'
              }`}
            >
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                  result.valid ? 'bg-green-500' : 'bg-red-500'
                }`}>
                  {result.valid ? (
                    <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  ) : (
                    <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  )}
                </div>
                
                <div className="flex-1">
                  <h3 className={`text-xl font-bold ${
                    result.valid ? 'text-green-800' : 'text-red-800'
                  }`}>
                    {result.valid ? '验证成功！' : '验证失败'}
                  </h3>
                  
                  {result.valid && result.code ? (
                    <div className="mt-3 space-y-2 text-sm">
                      <p className="text-green-700">
                        <span className="font-medium">票号:</span> {result.code.ticketId}
                      </p>
                      <p className="text-green-700">
                        <span className="font-medium">活动ID:</span> {result.code.eventId}
                      </p>
                      <p className="text-green-700">
                        <span className="font-medium">有效期:</span> {result.code.expiresAt.toLocaleString()}
                      </p>
                      <p className="text-green-700">
                        <span className="font-medium">验证时间:</span> {result.timestamp.toLocaleString()}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-2 text-red-600">
                      {result.error}
                    </p>
                  )}
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={clearResult}
                className="w-full mt-4 py-2 rounded-lg font-medium bg-white border border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                继续验证其他票
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-8 bg-white rounded-2xl shadow-lg p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">已生成的验证码</h3>
          
          {storedCodes.length === 0 ? (
            <p className="text-gray-500 text-center py-8">暂无已生成的验证码</p>
          ) : (
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {storedCodes.map((code) => (
                <motion.div
                  key={code.code}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={`p-4 rounded-lg border-2 flex items-center justify-between ${
                    code.used
                      ? 'bg-gray-50 border-gray-200'
                      : 'bg-blue-50 border-blue-200'
                  }`}
                >
                  <div>
                    <p className={`font-mono font-bold text-lg ${
                      code.used ? 'text-gray-400 line-through' : 'text-blue-600'
                    }`}>
                      {code.code}
                    </p>
                    <p className="text-sm text-gray-500">
                      票号: {code.ticketId}
                    </p>
                  </div>
                  
                  <div className="text-right">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      code.used
                        ? 'bg-gray-200 text-gray-600'
                        : 'bg-green-100 text-green-700'
                    }`}>
                      {code.used ? '已使用' : '有效'}
                    </span>
                    <p className="text-xs text-gray-400 mt-1">
                      {code.usedAt 
                        ? `使用于 ${code.usedAt.toLocaleString()}`
                        : `过期于 ${code.expiresAt.toLocaleString()}`
                      }
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
