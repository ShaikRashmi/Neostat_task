export interface Message {
  id: string;
  role: 'user' | 'model' | 'system';
  content: string;
  isError?: boolean;
}

export interface BookingDetails {
  fullName: string;
  email: string;
  phoneNumber: string;
  serviceType: string;
  date: string;
  time: string;
}

// Mock Database Record
export interface BookingRecord extends BookingDetails {
  id: string;
  status: 'confirmed' | 'pending';
  timestamp: string;
}

export enum ToolName {
  QueryKnowledgeBase = 'query_knowledge_base',
  SaveBookingToDb = 'save_booking_to_db',
  SendEmailConfirmation = 'send_email_confirmation',
}