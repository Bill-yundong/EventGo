export interface SerialNumber {
  serial: string;
  formatted: string;
  timestamp: number;
  checksum: string;
  rawBytes: Uint8Array;
}

export interface SerialNumberOptions {
  length?: number;
  format?: 'numeric' | 'alphanumeric' | 'hex' | 'base32' | 'base64';
  includeChecksum?: boolean;
  includeTimestamp?: boolean;
  groupSize?: number;
  separator?: string;
  prefix?: string;
}

const DEFAULT_OPTIONS: Required<SerialNumberOptions> = {
  length: 12,
  format: 'alphanumeric',
  includeChecksum: true,
  includeTimestamp: true,
  groupSize: 4,
  separator: '-',
  prefix: ''
};

const ALPHANUMERIC_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BASE32_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const NUMERIC_CHARS = '0123456789';

export class UniqueSerialNumberGenerator {
  private counter: number = 0;
  private lastTimestamp: number = 0;
  private initialized: boolean = false;

  async init(): Promise<void> {
    if (this.initialized) return;
    
    if (typeof crypto === 'undefined' || !crypto.getRandomValues) {
      throw new Error('Web Crypto API is not available');
    }
    
    this.initialized = true;
  }

  async generate(options: SerialNumberOptions = {}): Promise<SerialNumber> {
    if (!this.initialized) {
      await this.init();
    }

    const opts = { ...DEFAULT_OPTIONS, ...options };
    
    const timestamp = Date.now();
    const timestampBytes = this.timestampToBytes(timestamp);
    
    let uniqueBytes: Uint8Array;
    
    if (opts.includeTimestamp) {
      const randomBytes = this.generateSecureRandomBytes(Math.ceil(opts.length / 2));
      const counterBytes = this.counterToBytes(this.getNextCounter(timestamp));
      
      uniqueBytes = this.concatenateBytes(
        timestampBytes.slice(-4),
        counterBytes.slice(-2),
        randomBytes
      );
    } else {
      uniqueBytes = this.generateSecureRandomBytes(Math.ceil(opts.length * 1.5));
    }

    let serial = this.encodeBytes(uniqueBytes, opts.format, opts.length);
    
    if (opts.prefix) {
      serial = opts.prefix + serial;
    }

    let checksum = '';
    if (opts.includeChecksum) {
      checksum = this.calculateChecksum(serial);
      serial = serial + checksum;
    }

    const formatted = this.formatSerial(serial, opts.groupSize, opts.separator);

    return {
      serial,
      formatted,
      timestamp,
      checksum,
      rawBytes: uniqueBytes
    };
  }

  async generateBatch(
    count: number,
    options: SerialNumberOptions = {}
  ): Promise<SerialNumber[]> {
    const serials: SerialNumber[] = [];
    const usedSerials = new Set<string>();
    
    while (serials.length < count) {
      const serial = await this.generate(options);
      
      if (!usedSerials.has(serial.serial)) {
        usedSerials.add(serial.serial);
        serials.push(serial);
      }
    }
    
    return serials;
  }

  verify(serial: string, options: SerialNumberOptions = {}): boolean {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    
    const cleanSerial = serial.replace(new RegExp(`\\${opts.separator}`, 'g'), '');
    
    if (opts.includeChecksum && cleanSerial.length > 1) {
      const checksum = cleanSerial.slice(-1);
      const serialWithoutChecksum = cleanSerial.slice(0, -1);
      const expectedChecksum = this.calculateChecksum(serialWithoutChecksum);
      
      if (checksum !== expectedChecksum) {
        return false;
      }
    }
    
    return true;
  }

  private getNextCounter(timestamp: number): number {
    if (timestamp === this.lastTimestamp) {
      this.counter = (this.counter + 1) & 0xFFFF;
    } else {
      this.counter = 0;
      this.lastTimestamp = timestamp;
    }
    return this.counter;
  }

  private generateSecureRandomBytes(length: number): Uint8Array {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return bytes;
  }

  private timestampToBytes(timestamp: number): Uint8Array {
    const bytes = new Uint8Array(8);
    for (let i = 0; i < 8; i++) {
      bytes[7 - i] = (timestamp >>> (i * 8)) & 0xFF;
    }
    return bytes;
  }

  private counterToBytes(counter: number): Uint8Array {
    const bytes = new Uint8Array(2);
    bytes[0] = (counter >> 8) & 0xFF;
    bytes[1] = counter & 0xFF;
    return bytes;
  }

  private concatenateBytes(...arrays: Uint8Array[]): Uint8Array {
    const totalLength = arrays.reduce((sum, arr) => sum + arr.length, 0);
    const result = new Uint8Array(totalLength);
    let offset = 0;
    
    for (const arr of arrays) {
      result.set(arr, offset);
      offset += arr.length;
    }
    
    return result;
  }

  private encodeBytes(
    bytes: Uint8Array,
    format: SerialNumberOptions['format'],
    targetLength: number
  ): string {
    let result = '';
    
    switch (format) {
      case 'numeric':
        result = this.encodeToNumeric(bytes, targetLength);
        break;
        
      case 'hex':
        result = this.encodeToHex(bytes).slice(0, targetLength);
        break;
        
      case 'base32':
        result = this.encodeToBase32(bytes).slice(0, targetLength);
        break;
        
      case 'base64':
        result = this.encodeToBase64(bytes).slice(0, targetLength);
        break;
        
      case 'alphanumeric':
      default:
        result = this.encodeToAlphanumeric(bytes, targetLength);
        break;
    }
    
    while (result.length < targetLength) {
      const extraBytes = this.generateSecureRandomBytes(4);
      result += this.encodeToAlphanumeric(extraBytes, targetLength - result.length);
    }
    
    return result.slice(0, targetLength);
  }

  private encodeToNumeric(bytes: Uint8Array, length: number): string {
    let result = '';
    let value = 0n;
    
    for (let i = 0; i < Math.min(bytes.length, 8); i++) {
      value = (value << 8n) | BigInt(bytes[i]);
    }
    
    while (result.length < length && value > 0n) {
      const index = Number(value % 10n);
      result = NUMERIC_CHARS[index] + result;
      value = value / 10n;
    }
    
    while (result.length < length) {
      const randomByte = this.generateSecureRandomBytes(1)[0];
      result = NUMERIC_CHARS[randomByte % 10] + result;
    }
    
    return result.slice(0, length);
  }

  private encodeToHex(bytes: Uint8Array): string {
    return Array.from(bytes)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
  }

  private encodeToBase32(bytes: Uint8Array): string {
    let result = '';
    let buffer = 0;
    let bitsRemaining = 0;
    
    for (const byte of bytes) {
      buffer = (buffer << 8) | byte;
      bitsRemaining += 8;
      
      while (bitsRemaining >= 5) {
        const index = (buffer >> (bitsRemaining - 5)) & 0x1F;
        result += BASE32_CHARS[index];
        bitsRemaining -= 5;
      }
    }
    
    if (bitsRemaining > 0) {
      const index = (buffer << (5 - bitsRemaining)) & 0x1F;
      result += BASE32_CHARS[index];
    }
    
    return result;
  }

  private encodeToBase64(bytes: Uint8Array): string {
    const binary = String.fromCharCode(...bytes);
    return btoa(binary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '')
      .toUpperCase();
  }

  private encodeToAlphanumeric(bytes: Uint8Array, length: number): string {
    let result = '';
    let buffer = 0;
    let bitsRemaining = 0;
    const mask = ALPHANUMERIC_CHARS.length - 1;
    
    for (const byte of bytes) {
      buffer = (buffer << 8) | byte;
      bitsRemaining += 8;
      
      while (bitsRemaining >= 5 && result.length < length) {
        const index = (buffer >> (bitsRemaining - 5)) & mask;
        result += ALPHANUMERIC_CHARS[index];
        bitsRemaining -= 5;
      }
      
      if (result.length >= length) break;
    }
    
    return result;
  }

  private calculateChecksum(serial: string): string {
    const weights = [2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1];
    let sum = 0;
    
    for (let i = 0; i < serial.length; i++) {
      const char = serial[i].toUpperCase();
      const value = ALPHANUMERIC_CHARS.indexOf(char);
      const weight = weights[i % weights.length];
      
      let product = value * weight;
      if (product >= 10) {
        product = Math.floor(product / 10) + (product % 10);
      }
      
      sum += product;
    }
    
    const checksumValue = (10 - (sum % 10)) % 10;
    return NUMERIC_CHARS[checksumValue];
  }

  private formatSerial(
    serial: string,
    groupSize: number,
    separator: string
  ): string {
    if (groupSize <= 0 || separator === '') {
      return serial;
    }
    
    const groups: string[] = [];
    for (let i = 0; i < serial.length; i += groupSize) {
      groups.push(serial.slice(i, i + groupSize));
    }
    
    return groups.join(separator);
  }
}

export const serialNumberGenerator = new UniqueSerialNumberGenerator();
