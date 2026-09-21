import api from './api';

export const createCreditCard = async (customerId: number, data: any) => {
  const response = await api.post(`/customers/${customerId}/credit-cards`, data);
  return response.data;
};

export const getCreditCards = async (customerId: number) => {
  const response = await api.get(`/customers/${customerId}/credit-cards`);
  return response.data;
};

export const updateCreditCard = async (customerId: number, id: number, data: any) => {
  const response = await api.patch(`/customers/${customerId}/credit-cards/${id}`, data);
  return response.data;
};

export const deleteCreditCard = async (customerId: number, id: number) => {
  const response = await api.delete(`/customers/${customerId}/credit-cards/${id}`);
  return response.data;
};
