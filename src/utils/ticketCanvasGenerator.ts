export interface TicketInfo {
  ticketId: string;
  eventName: string;
  eventDate: string;
  eventLocation: string;
  ticketType: 'standard' | 'premium' | 'vip';
  price: number;
  attendeeName?: string;
  attendeeEmail?: string;
  verificationCode: string;
  purchaseDate: string;
  seatNumber?: string;
  gate?: string;
}

export interface TicketStyle {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  textColor: string;
  backgroundColor: string;
}

export interface GeneratedTicket {
  dataUrl: string;
  width: number;
  height: number;
  ticketInfo: TicketInfo;
}

const DEFAULT_TICKET_STYLES: Record<string, TicketStyle> = {
  standard: {
    primaryColor: '#3B82F6',
    secondaryColor: '#1D4ED8',
    accentColor: '#60A5FA',
    textColor: '#1F2937',
    backgroundColor: '#FFFFFF'
  },
  premium: {
    primaryColor: '#10B981',
    secondaryColor: '#059669',
    accentColor: '#34D399',
    textColor: '#064E3B',
    backgroundColor: '#ECFDF5'
  },
  vip: {
    primaryColor: '#F59E0B',
    secondaryColor: '#D97706',
    accentColor: '#FBBF24',
    textColor: '#78350F',
    backgroundColor: '#FFFBEB'
  }
};

export class TicketCanvasGenerator {
  private width: number = 600;
  private height: number = 300;
  private animationFrame: number | null = null;
  private noiseOffset: number = 0;

  constructor(width: number = 600, height: number = 300) {
    this.width = width;
    this.height = height;
  }

  private createCanvas(): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = this.width;
    canvas.height = this.height;
    return canvas;
  }

  private drawObscurePattern(
    ctx: CanvasRenderingContext2D,
    style: TicketStyle,
    animationOffset: number = 0
  ): void {
    this.drawNoisePattern(ctx, style, animationOffset);
    this.drawWavePattern(ctx, style, animationOffset);
    this.drawGridPattern(ctx, style, animationOffset);
    this.drawDotPattern(ctx, style, animationOffset);
    this.drawLinePattern(ctx, style, animationOffset);
  }

  private drawNoisePattern(
    ctx: CanvasRenderingContext2D,
    style: TicketStyle,
    offset: number
  ): void {
    const imageData = ctx.createImageData(this.width, this.height);
    const data = imageData.data;
    
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const i = (y * this.width + x) * 4;
        
        const noise1 = Math.sin((x + offset) * 0.02) * Math.cos((y + offset) * 0.015) * 255;
        const noise2 = Math.sin((x - offset) * 0.01 + y * 0.02) * 255;
        const noise = (noise1 + noise2) / 2;
        
        const primaryColor = this.hexToRgb(style.primaryColor);
        const secondaryColor = this.hexToRgb(style.secondaryColor);
        
        const mixFactor = (Math.sin(offset * 0.01 + x * 0.005 + y * 0.003) + 1) / 2;
        
        data[i] = primaryColor.r + (secondaryColor.r - primaryColor.r) * mixFactor + noise * 0.08;
        data[i + 1] = primaryColor.g + (secondaryColor.g - primaryColor.g) * mixFactor + noise * 0.08;
        data[i + 2] = primaryColor.b + (secondaryColor.b - primaryColor.b) * mixFactor + noise * 0.08;
        data[i + 3] = 30 + Math.abs(Math.sin((x + y + offset) * 0.02)) * 40;
      }
    }
    
    ctx.putImageData(imageData, 0, 0);
  }

  private drawWavePattern(
    ctx: CanvasRenderingContext2D,
    style: TicketStyle,
    offset: number
  ): void {
    ctx.save();
    ctx.globalAlpha = 0.15;
    ctx.strokeStyle = style.accentColor;
    ctx.lineWidth = 1;
    
    for (let y = 0; y < this.height; y += 8) {
      ctx.beginPath();
      for (let x = 0; x < this.width; x += 2) {
        const waveOffset = Math.sin((x + offset) * 0.02 + y * 0.03 + offset * 0.01) * 15;
        const yPos = y + waveOffset;
        
        if (x === 0) {
          ctx.moveTo(x, yPos);
        } else {
          ctx.lineTo(x, yPos);
        }
      }
      ctx.stroke();
    }
    
    ctx.restore();
  }

  private drawGridPattern(
    ctx: CanvasRenderingContext2D,
    style: TicketStyle,
    offset: number
  ): void {
    ctx.save();
    ctx.globalAlpha = 0.1;
    ctx.strokeStyle = style.secondaryColor;
    ctx.lineWidth = 0.5;
    
    const gridSize = 20 + Math.sin(offset * 0.005) * 5;
    
    for (let x = 0; x < this.width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }
    
    for (let y = 0; y < this.height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }
    
    ctx.restore();
  }

  private drawDotPattern(
    ctx: CanvasRenderingContext2D,
    style: TicketStyle,
    offset: number
  ): void {
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = style.accentColor;
    
    const dotSpacing = 30;
    const dotSize = 2 + Math.sin(offset * 0.01) * 1;
    
    for (let y = 15; y < this.height; y += dotSpacing) {
      for (let x = 15; x < this.width; x += dotSpacing) {
        const jitterX = Math.sin((x + offset) * 0.05 + y * 0.03) * 5;
        const jitterY = Math.cos((x - offset) * 0.04 + y * 0.05) * 5;
        const sizeVariation = Math.sin((x + y + offset) * 0.02) * 1.5;
        
        ctx.beginPath();
        ctx.arc(x + jitterX, y + jitterY, dotSize + Math.abs(sizeVariation), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    
    ctx.restore();
  }

  private drawLinePattern(
    ctx: CanvasRenderingContext2D,
    style: TicketStyle,
    offset: number
  ): void {
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.strokeStyle = style.primaryColor;
    ctx.lineWidth = 0.5;
    
    for (let i = -this.height; i < this.width + this.height; i += 15) {
      const yOffset = Math.sin((i + offset) * 0.01) * 20;
      
      ctx.beginPath();
      ctx.moveTo(i + yOffset, 0);
      ctx.lineTo(i + this.height + yOffset, this.height);
      ctx.stroke();
    }
    
    ctx.restore();
  }

  private drawTicketBorder(
    ctx: CanvasRenderingContext2D,
    style: TicketStyle
  ): void {
    const cornerRadius = 15;
    
    ctx.save();
    ctx.strokeStyle = style.secondaryColor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    
    ctx.beginPath();
    ctx.moveTo(cornerRadius, 0);
    ctx.lineTo(this.width - cornerRadius, 0);
    ctx.quadraticCurveTo(this.width, 0, this.width, cornerRadius);
    ctx.lineTo(this.width, this.height - cornerRadius);
    ctx.quadraticCurveTo(this.width, this.height, this.width - cornerRadius, this.height);
    ctx.lineTo(cornerRadius, this.height);
    ctx.quadraticCurveTo(0, this.height, 0, this.height - cornerRadius);
    ctx.lineTo(0, cornerRadius);
    ctx.quadraticCurveTo(0, 0, cornerRadius, 0);
    ctx.closePath();
    ctx.stroke();
    
    ctx.restore();
    
    this.drawPerforation(ctx, style);
  }

  private drawPerforation(
    ctx: CanvasRenderingContext2D,
    style: TicketStyle
  ): void {
    const perforationX = this.width * 0.7;
    
    ctx.save();
    ctx.strokeStyle = style.secondaryColor;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.lineDashOffset = this.noiseOffset * 0.1;
    
    ctx.beginPath();
    ctx.moveTo(perforationX, 20);
    ctx.lineTo(perforationX, this.height - 20);
    ctx.stroke();
    
    ctx.setLineDash([]);
    ctx.fillStyle = style.backgroundColor;
    
    ctx.beginPath();
    ctx.arc(perforationX, 20, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    ctx.beginPath();
    ctx.arc(perforationX, this.height - 20, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    ctx.restore();
  }

  private drawTicketContent(
    ctx: CanvasRenderingContext2D,
    ticketInfo: TicketInfo,
    style: TicketStyle
  ): void {
    const perforationX = this.width * 0.7;
    
    ctx.save();
    ctx.fillStyle = style.backgroundColor;
    ctx.fillRect(20, 20, perforationX - 40, this.height - 40);
    ctx.fillRect(perforationX + 20, 20, this.width - perforationX - 40, this.height - 40);
    ctx.restore();
    
    this.drawMainTicketContent(ctx, ticketInfo, style, perforationX);
    this.drawStubContent(ctx, ticketInfo, style, perforationX);
  }

  private drawMainTicketContent(
    ctx: CanvasRenderingContext2D,
    ticketInfo: TicketInfo,
    style: TicketStyle,
    perforationX: number
  ): void {
    const padding = 35;
    const contentWidth = perforationX - padding * 2;
    
    ctx.save();
    ctx.fillStyle = style.primaryColor;
    ctx.fillRect(padding, padding, contentWidth, 50);
    
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(ticketInfo.eventName, padding + 15, padding + 32);
    
    ctx.fillStyle = style.textColor;
    ctx.font = '12px Arial, sans-serif';
    ctx.fillText('EVENT', padding + 15, padding + 15);
    ctx.restore();
    
    const detailsY = padding + 70;
    
    ctx.save();
    ctx.fillStyle = style.textColor;
    ctx.font = '14px Arial, sans-serif';
    
    ctx.fillText('日期', padding, detailsY + 20);
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.fillText(ticketInfo.eventDate, padding, detailsY + 40);
    
    ctx.font = '14px Arial, sans-serif';
    ctx.fillText('地点', padding + 150, detailsY + 20);
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.fillText(ticketInfo.eventLocation, padding + 150, detailsY + 40);
    
    if (ticketInfo.seatNumber) {
      ctx.font = '14px Arial, sans-serif';
      ctx.fillText('座位', padding, detailsY + 70);
      ctx.font = 'bold 16px Arial, sans-serif';
      ctx.fillText(ticketInfo.seatNumber, padding, detailsY + 90);
    }
    
    if (ticketInfo.gate) {
      ctx.font = '14px Arial, sans-serif';
      ctx.fillText('入口', padding + 150, detailsY + 70);
      ctx.font = 'bold 16px Arial, sans-serif';
      ctx.fillText(ticketInfo.gate, padding + 150, detailsY + 90);
    }
    
    ctx.restore();
    
    this.drawVerificationCode(ctx, ticketInfo, style, padding);
    
    const bottomY = this.height - 60;
    
    ctx.save();
    ctx.fillStyle = style.secondaryColor;
    ctx.font = '10px Arial, sans-serif';
    ctx.fillText(`票号: ${ticketInfo.ticketId}`, padding, bottomY + 15);
    ctx.fillText(`购买日期: ${ticketInfo.purchaseDate}`, padding, bottomY + 30);
    ctx.restore();
    
    if (ticketInfo.attendeeName) {
      ctx.save();
      ctx.fillStyle = style.textColor;
      ctx.font = '14px Arial, sans-serif';
      ctx.fillText('持票人', contentWidth - 100, bottomY + 15);
      ctx.font = 'bold 14px Arial, sans-serif';
      ctx.fillText(ticketInfo.attendeeName, contentWidth - 100, bottomY + 30);
      ctx.restore();
    }
  }

  private drawVerificationCode(
    ctx: CanvasRenderingContext2D,
    ticketInfo: TicketInfo,
    style: TicketStyle,
    padding: number
  ): void {
    const codeY = this.height - 120;
    const codeWidth = 200;
    const codeHeight = 60;
    
    ctx.save();
    ctx.strokeStyle = style.primaryColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(padding, codeY, codeWidth, codeHeight);
    
    ctx.fillStyle = style.primaryColor;
    ctx.font = '10px Arial, sans-serif';
    ctx.fillText('唯一核销序列号', padding + 10, codeY + 20);
    
    ctx.fillStyle = style.textColor;
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      this.formatVerificationCode(ticketInfo.verificationCode),
      padding + codeWidth / 2,
      codeY + 42
    );
    ctx.textAlign = 'left';
    
    ctx.restore();
    
    this.drawMiniQR(ctx, ticketInfo, style, padding + codeWidth + 20, codeY);
  }

  private drawMiniQR(
    ctx: CanvasRenderingContext2D,
    ticketInfo: TicketInfo,
    style: TicketStyle,
    x: number,
    y: number
  ): void {
    const size = 60;
    const cellSize = 4;
    const gridSize = 15;
    
    ctx.save();
    ctx.fillStyle = style.textColor;
    
    const seed = this.hashCode(ticketInfo.verificationCode);
    
    for (let i = 0; i < gridSize; i++) {
      for (let j = 0; j < gridSize; j++) {
        const isCorner = 
          (i < 3 && j < 3) ||
          (i < 3 && j >= gridSize - 3) ||
          (i >= gridSize - 3 && j < 3);
        
        const isCenter = i >= 5 && i < 10 && j >= 5 && j < 10;
        
        const shouldFill = isCorner || isCenter || 
          (this.pseudoRandom(seed, i, j) > 0.5);
        
        if (shouldFill) {
          ctx.fillRect(
            x + (i * cellSize),
            y + (j * cellSize),
            cellSize,
            cellSize
          );
        }
      }
    }
    
    ctx.restore();
  }

  private drawStubContent(
    ctx: CanvasRenderingContext2D,
    ticketInfo: TicketInfo,
    style: TicketStyle,
    perforationX: number
  ): void {
    const padding = 20;
    const stubX = perforationX + padding;
    const stubWidth = this.width - perforationX - padding * 2;
    
    ctx.save();
    ctx.translate(stubX + stubWidth / 2, this.height / 2);
    ctx.rotate(Math.PI / 2);
    
    ctx.fillStyle = style.primaryColor;
    ctx.fillRect(-stubWidth / 2, -25, stubWidth, 50);
    
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ticketInfo.ticketType.toUpperCase(), 0, -8);
    
    ctx.font = '10px Arial, sans-serif';
    ctx.fillText(`¥${ticketInfo.price}`, 0, 10);
    
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.restore();
    
    ctx.save();
    ctx.fillStyle = style.textColor;
    ctx.font = '9px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('票根', stubX + stubWidth / 2, this.height - 35);
    ctx.restore();
  }

  private formatVerificationCode(code: string): string {
    if (code.length >= 8) {
      return `${code.slice(0, 4)} ${code.slice(4, 8)}`;
    }
    return code;
  }

  private hexToRgb(hex: string): { r: number; g: number; b: number } {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : { r: 0, g: 0, b: 0 };
  }

  private hashCode(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  }

  private pseudoRandom(seed: number, x: number, y: number): number {
    const value = Math.sin(seed * 0.001 + x * 12.9898 + y * 78.233) * 43758.5453;
    return value - Math.floor(value);
  }

  generateTicket(
    ticketInfo: TicketInfo,
    animated: boolean = false
  ): GeneratedTicket {
    const canvas = this.createCanvas();
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      throw new Error('Could not get canvas context');
    }

    const style = DEFAULT_TICKET_STYLES[ticketInfo.ticketType] || DEFAULT_TICKET_STYLES.standard;

    this.drawObscurePattern(ctx, style, this.noiseOffset);
    this.drawTicketBorder(ctx, style);
    this.drawTicketContent(ctx, ticketInfo, style);

    if (animated) {
      this.noiseOffset += 0.5;
    }

    return {
      dataUrl: canvas.toDataURL('image/png'),
      width: this.width,
      height: this.height,
      ticketInfo
    };
  }

  async generateAnimatedTicket(
    ticketInfo: TicketInfo,
    duration: number = 2000
  ): Promise<string[]> {
    const frames: string[] = [];
    const startTime = Date.now();
    
    while (Date.now() - startTime < duration) {
      const ticket = this.generateTicket(ticketInfo, true);
      frames.push(ticket.dataUrl);
      
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    
    return frames;
  }

  downloadTicket(ticket: GeneratedTicket, filename: string = 'ticket.png'): void {
    const link = document.createElement('a');
    link.download = filename;
    link.href = ticket.dataUrl;
    link.click();
  }
}

export const ticketGenerator = new TicketCanvasGenerator();
