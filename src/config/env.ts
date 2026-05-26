import { DataMode } from '../types/domain';

const value = process.env.EXPO_PUBLIC_DATA_MODE;

export const DATA_MODE: DataMode = value === 'real' ? 'real' : 'mock';
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'https://api.example.com';
