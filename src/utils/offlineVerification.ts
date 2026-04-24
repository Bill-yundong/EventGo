import type { 
  VerificationCode, 
  VerificationResult, 
  CodeGenerationOptions 
} from '../types';

const DEFAULT_OPTIONS: Required<CodeGenerationOptions> = {
  length: 8,
  format: 'alphanumeric',
  expiresInMinutes: 1440
};

const CHARACTER_SETS = {
  numeric: '0123456789',
  alphanumeric: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
  mixed: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
};

export class OfflineVerificationEngine {
  private secretKey: CryptoKey | null = null;
  private initialized: boolean = false;

  async init(secret: string): Promise<void> {
    if (this.initialized) return;

    const encoder = new TextEncoder();
    const keyData = encoder.encode(secret);
    
    this.secretKey = await crypto.subtle.importKey(
      'raw',
      keyData,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign', 'verify']
    );

    this.initialized = true;
  }

  async generateCode(
    ticketId: string,
    eventId: string,
    options: CodeGenerationOptions = {}
  ): Promise<VerificationCode> {
    if (!this.initialized || !this.secretKey) {
      throw new Error('Engine not initialized. Call init() first.');
    }

    const opts = { ...DEFAULT_OPTIONS, ...options };
    const charset = CHARACTER_SETS[opts.format];
    
    const randomValues = crypto.getRandomValues(new Uint8Array(opts.length));
    let code = '';
    for (let i = 0; i < opts.length; i++) {
      code += charset[randomValues[i] % charset.length];
    }

    const createdAt = new Date();
    const expiresAt = new Date(createdAt.getTime() + opts.expiresInMinutes * 60 * 1000);

    const signature = await this.createSignature(
      code,
      ticketId,
      eventId,
      createdAt
    );

    return {
      code,
      ticketId,
      eventId,
      createdAt,
      expiresAt,
      used: false,
      signature
    };
  }

  async verifyCode(
    code: string,
    ticketId: string,
    eventId: string,
    storedCode: VerificationCode
  ): Promise<VerificationResult> {
    if (!this.initialized || !this.secretKey) {
      return {
        valid: false,
        error: 'Engine not initialized',
        timestamp: new Date()
      };
    }

    const now = new Date();

    if (storedCode.used) {
      return {
        valid: false,
        error: 'Code already used',
        timestamp: now
      };
    }

    if (now > storedCode.expiresAt) {
      return {
        valid: false,
        error: 'Code has expired',
        timestamp: now
      };
    }

    if (storedCode.ticketId !== ticketId || storedCode.eventId !== eventId) {
      return {
        valid: false,
        error: 'Invalid ticket or event',
        timestamp: now
      };
    }

    const signatureValid = await this.verifySignature(
      storedCode.signature,
      storedCode.code,
      ticketId,
      eventId,
      storedCode.createdAt
    );

    if (!signatureValid) {
      return {
        valid: false,
        error: 'Invalid signature',
        timestamp: now
      };
    }

    if (storedCode.code !== code) {
      return {
        valid: false,
        error: 'Code mismatch',
        timestamp: now
      };
    }

    return {
      valid: true,
      code: storedCode,
      timestamp: now
    };
  }

  async markAsUsed(code: VerificationCode): Promise<VerificationCode> {
    return {
      ...code,
      used: true,
      usedAt: new Date()
    };
  }

  generateQRData(code: VerificationCode): string {
    const data = {
      code: code.code,
      ticketId: code.ticketId,
      eventId: code.eventId,
      signature: code.signature,
      createdAt: code.createdAt.toISOString()
    };
    return btoa(JSON.stringify(data));
  }

  parseQRData(qrData: string): Partial<VerificationCode> | null {
    try {
      const decoded = atob(qrData);
      const data = JSON.parse(decoded);
      return {
        code: data.code,
        ticketId: data.ticketId,
        eventId: data.eventId,
        signature: data.signature,
        createdAt: data.createdAt ? new Date(data.createdAt) : undefined
      };
    } catch {
      return null;
    }
  }

  private async createSignature(
    code: string,
    ticketId: string,
    eventId: string,
 createdAt: Date
  ): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(
      `${code}:${ticketId}:${eventId}:${createdAt.getTime()}`
    );
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  private async verifySignature(
    signature: string,
    code: string,
    ticketId: string,
    eventId: string,
    createdAt: Date
  ): Promise<boolean> {
    const expectedSignature = await this.createSignature(
      code,
      ticketId,
      eventId,
      createdAt
    );
    return signature === expectedSignature;
  }
}

export const verificationEngine = new OfflineVerificationEngine();
