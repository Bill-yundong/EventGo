export interface Ticket {
  id: string;
  eventId: string;
  eventName: string;
  ticketType: 'standard' | 'premium' | 'vip';
  price: number;
  quantity: number;
  purchasedAt: Date;
  status: 'available' | 'selected' | 'in_transit' | 'purchased' | 'cancelled';
  verificationCode?: string;
  attendeeName?: string;
  attendeeEmail?: string;
}

export interface Activity {
  id: string;
  name: string;
  description: string;
  type: 'sports' | 'board_game' | 'social' | 'other';
  date: Date;
  location: string;
  maxAttendees: number;
  currentAttendees: number;
  tickets: Ticket[];
  image?: string;
  tags: string[];
}

export interface TicketFlowState {
  phase: 'selection' | 'checkout' | 'confirmation' | 'verification';
  selectedTickets: Ticket[];
  progress: number;
}

export interface HeatmapData {
  x: number;
  y: number;
  intensity: number;
  label: string;
}

export interface SimulationResult {
  totalRequests: number;
  successRate: number;
  averageResponseTime: number;
  peakConcurrency: number;
  timestamp: Date;
}

export interface VerificationCode {
  code: string;
  ticketId: string;
  eventId: string;
  createdAt: Date;
  expiresAt: Date;
  used: boolean;
  usedAt?: Date;
  signature: string;
}

export interface VerificationResult {
  valid: boolean;
  code?: VerificationCode;
  error?: string;
  timestamp: Date;
}

export interface CodeGenerationOptions {
  length?: number;
  format?: 'numeric' | 'alphanumeric' | 'mixed';
  expiresInMinutes?: number;
}
