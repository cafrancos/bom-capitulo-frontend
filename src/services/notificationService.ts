import api from "./api";
import type { CustomerNotification } from "../types/customer/Notification";

// RN0046 - notificações do cliente
export const getNotifications = async (customerId: number): Promise<CustomerNotification[]> => {
  const response = await api.get(`/customers/${customerId}/notifications`);
  return response.data;
};

export const markNotificationAsRead = async (customerId: number, id: number): Promise<CustomerNotification> => {
  const response = await api.patch(`/customers/${customerId}/notifications/${id}/read`);
  return response.data;
};
