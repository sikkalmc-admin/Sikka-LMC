import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const formatVehicleNumber = (val: string) => {
  return val.toUpperCase().replace(/[^A-Z0-9]/g, '');
};

export const validateVehicleNumber = (val: string) => {
  // Format: First 2 letters = State Code, Next 2 digits = RTO Code, Optional 1–3 letters, Last 4 digits = Number
  // Examples: DL01LAC3210, HP932190, UP12BT2177
  const regex = /^[A-Z]{2}\d{2}[A-Z]{0,3}\d{4}$/;
  return regex.test(val);
};

export const formatDate = (date: Date | string) => {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return 'N/A';
  
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const day = d.getDate().toString().padStart(2, '0');
  const month = months[d.getMonth()];
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
};

export const formatDateTime = (date: Date | string) => {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return 'N/A';
  
  const datePart = formatDate(d);
  const h = d.getHours().toString().padStart(2, '0');
  const min = d.getMinutes().toString().padStart(2, '0');
  return `${datePart} ${h}:${min}`;
};

export const formatTrackTime = (date: Date | string) => {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return 'N/A';
  
  const day = d.getDate().toString().padStart(2, '0');
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  const year = d.getFullYear();
  const h = d.getHours().toString().padStart(2, '0');
  const min = d.getMinutes().toString().padStart(2, '0');
  
  return `Date ${day}-${month}-${year} Time ${h}:${min}`;
};
