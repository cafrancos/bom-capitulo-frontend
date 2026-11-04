// Cliente como devolvido pela API (GET /customers)
export interface Customer {
  id: number;
  name: string;
  email: string;
  cpf: string;
  gender: string;
  birthDate: string;
  isActive: boolean;
}
