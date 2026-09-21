import api from './api';

export const createPhone = async (customerId: number, data: any) => {
  const response = await api.post(`/customers/${customerId}/phones`, data);
  return response.data;
};

export const getPhones = async (customerId: number) => {
  const response = await api.get(`/customers/${customerId}/phones`);
  return response.data;
};

export const updatePhone = async (customerId: number, id: number, data: any) => {
  const response = await api.patch(`/customers/${customerId}/phones/${id}`, data);
  return response.data;
};

export const deletePhone = async (customerId: number, id: number) => {
  const response = await api.delete(`/customers/${customerId}/phones/${id}`);
  return response.data;
};
