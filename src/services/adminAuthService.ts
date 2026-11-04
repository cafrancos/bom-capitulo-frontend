import api from "./api";

// Sessão do perfil administrador (token devolvido pelo login do admin)
export interface AdminSession {
  token: string;
  name: string;
}

const ADMIN_SESSION_KEY = "admin";

export const loginAdmin = async (username: string, password: string): Promise<AdminSession> => {
  const response = await api.post("/admin/login", { username, password });
  const session: AdminSession = { token: response.data.token, name: response.data.name };
  sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
  return session;
};

export function getAdminSession(): AdminSession | null {
  try {
    const stored = sessionStorage.getItem(ADMIN_SESSION_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

export function clearAdminSession() {
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
}

// Cabeçalho que identifica o administrador nas rotas restritas
export function adminAuthHeader(): Record<string, string> {
  const session = getAdminSession();
  return session ? { Authorization: `Bearer ${session.token}` } : {};
}
