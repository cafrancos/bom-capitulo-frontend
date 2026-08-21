import type { User } from "../types/login/User";

export const mockUsers: User[] = [
  {
    email: "cliente@email.com",
    password: "123456",
    type: "Customer"
  },
  {
    email: "admin@email.com",
    password: "123456",
    type: "Admin"
  }
];