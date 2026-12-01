import axios from 'axios';

// Endereço da API: VITE_API_URL no .env do front (publicação) ou a API local em desenvolvimento
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3000',
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;
