import api from './api';
import { adminAuthHeader } from './adminAuthService';
import type { Customer } from '../types/customer/Customer';

// Tipos
// Endereço informado no cadastro (o nome "Cobrança" ou "Entrega" é definido pela API)
export interface CustomerAddressData {
  residenceType: string;
  streetType: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  zipCode: string;
  city: string;
  state: string;
  country: string;
  notes?: string;
}

// RN0021/RN0022/RN0026 - o cadastro leva o telefone e os endereços de cobrança e de entrega
export interface CreateCustomerData {
  name: string;
  email: string;
  cpf: string;
  gender: string;
  birthDate: string;
  password: string;
  confirmPassword: string;
  phone: { type: string; areaCode: string; number: string };
  billingAddress: CustomerAddressData;
  deliveryAddress: CustomerAddressData;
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


// RN0027 - ranking numérico do cliente pelo perfil de compras (calculado pela API)
export interface CustomerRanking {
  customerId: number;
  position: number;
  totalCustomers: number;
  score: number;
  totalSpent: number;
  purchases: number;
}

// Ranking de todos os clientes ativos (somente administrador)
export const getCustomersRanking = async (): Promise<CustomerRanking[]> => {
  const response = await api.get('/admin/customers/ranking', { headers: adminAuthHeader() });
  return response.data;
};

// Ranking do próprio cliente logado
export const getMyRanking = async (customer: { id: number; token: string }): Promise<CustomerRanking> => {
  const response = await api.get(`/customers/${customer.id}/ranking`, {
    headers: { Authorization: `Bearer ${customer.token}` },
  });
  return response.data;
};
