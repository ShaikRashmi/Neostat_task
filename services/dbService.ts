
import { Booking, Customer } from '../types';

const STORAGE_KEY_BOOKINGS = 'zenbook_bookings';
const STORAGE_KEY_CUSTOMERS = 'zenbook_customers';

export const dbService = {
  getBookings: (): Booking[] => {
    const data = localStorage.getItem(STORAGE_KEY_BOOKINGS);
    return data ? JSON.parse(data) : [];
  },

  getCustomers: (): Customer[] => {
    const data = localStorage.getItem(STORAGE_KEY_CUSTOMERS);
    return data ? JSON.parse(data) : [];
  },

  saveBooking: (booking: Omit<Booking, 'id' | 'createdAt' | 'status'>): string => {
    const bookings = dbService.getBookings();
    const customers = dbService.getCustomers();
    
    // Simple ID generation
    const id = `BK-${Math.floor(1000 + Math.random() * 9000)}`;
    const customerId = `CU-${Math.floor(1000 + Math.random() * 9000)}`;

    const newBooking: Booking = {
      ...booking,
      id,
      customerId,
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    };

    // Update customers if email is new
    if (!customers.find(c => c.email === booking.customerEmail)) {
      customers.push({
        id: customerId,
        name: booking.customerName,
        email: booking.customerEmail,
        phone: booking.phone,
      });
      localStorage.setItem(STORAGE_KEY_CUSTOMERS, JSON.stringify(customers));
    }

    bookings.push(newBooking);
    localStorage.setItem(STORAGE_KEY_BOOKINGS, JSON.stringify(bookings));
    return id;
  },

  deleteBooking: (id: string) => {
    const bookings = dbService.getBookings().filter(b => b.id !== id);
    localStorage.setItem(STORAGE_KEY_BOOKINGS, JSON.stringify(bookings));
  }
};
