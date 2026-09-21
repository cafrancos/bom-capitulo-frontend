import api from './api';

export const createAddress = async (customerId: number, data: any) => {
  const response = await api.post(`/customers/${customerId}/addresses`, data);
  return response.data;
};

export const getAddresses = async (customerId: number) => {
  const response = await api.get(`/customers/${customerId}/addresses`);
  return response.data;
};

export const updateAddress = async (customerId: number, id: number, data: any) => {
  const response = await api.patch(`/customers/${customerId}/addresses/${id}`, data);
  return response.data;
};

export const deleteAddress = async (customerId: number, id: number) => {
  const response = await api.delete(`/customers/${customerId}/addresses/${id}`);
  return response.data;
};
