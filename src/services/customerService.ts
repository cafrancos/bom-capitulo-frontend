import api from './api';
import type { Customer } from '../types/customer/Customer';

// Tipos
export interface CreateCustomerData {
  name: string;
  email: string;
  cpf: string;
  gender: string;
  birthDate: string;
  password: string;
  confirmPassword: string;
}

export interface UpdateCustomerData {
  name?: string;
  email?: string;
  gender?: string;
  birthDate?: string;
  password?: string;
  confirmPassword?: string;
}

//Cadastrar cliente
export const createCustomer = async (data: CreateCustomerData) => {
  const response = await api.post('/customers', data);
  return response.data;
};

//Listar clientes ativos
export const getCustomers = async (): Promise<Customer[]> => {
  const response = await api.get('/customers');
  return response.data;
};

//Buscar cliente por id
export const getCustomerById = async (id: number) => {
  const response = await api.get(`/customers/${id}`);
  return response.data;
};

//Alterar cliente
export const updateCustomer = async (id: number, data: UpdateCustomerData) => {
  const response = await api.patch(`/customers/${id}`, data);
  return response.data;
};

//Inativar cliente
export const deactivateCustomer = async (id: number) => {
  const response = await api.patch(`/customers/${id}/deactivate`);
  return response.data;
};

// Login do cliente
export const loginCustomer = async (id: number, password: string) => {
  const response = await api.post('/customers/login', { id, password });
  return response.data;
};

