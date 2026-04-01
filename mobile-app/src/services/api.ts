import axios from 'axios';

// Update this to your computer's local network IP address if testing on a physical device.
// e.g. 'http://192.168.x.x:8000/api'
// If testing on android emulator, you can use 'http://10.0.2.2:8000/api'
export const API_BASE_URL = 'http://10.55.126.109:8000/api'; 

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Optionally setup interceptors for auth token here in the future
export default api;
