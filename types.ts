
export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
}

export interface Booking {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  // Fix: Added phone property to match Customer data and BookingPayload
  phone: string;
  bookingType: string;
  date: string;
  time: string;
  status: 'confirmed' | 'pending' | 'cancelled';
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: Date;
}

export interface PDFContext {
  fileName: string;
  content: string;
}

export interface BookingPayload {
  name: string;
  email: string;
  phone: string;
  type: string;
  date: string;
  time: string;
}
