import { useState } from "react";
import { useNavigate } from "react-router-dom";
import loginStyles from "../styles/Login.module.css";
import type { UserType } from "../types/login/User";
import { loginCustomer } from "../services/customerService";
import { loginAdmin } from "../services/adminAuthService";

function Login() {
  const [clientCode, setClientCode] = useState("");
  const [password, setPassword] = useState("");
  const [userType, setUserType] = useState<UserType>("Customer");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const navigate = useNavigate();

  async function handleLogin() {
    
    setError(null);

    // Perfil administrador: login real, que devolve o token de acesso às rotas do admin
    if (userType === "Admin") {
      if (!clientCode || !password) {
        setError("Preencha o usuário e a senha.");
        return;
      }
      setLoading(true);
      try {
        await loginAdmin(clientCode.trim(), password);
        navigate("/admin");
      } catch (err: unknown) {
        const message = (err as { response?: { data?: { message?: string } } }).response?.data?.message;
        setError(message === 'Usuário ou senha de administrador incorretos'
          ? 'Usuário ou senha de administrador incorretos.'
          : 'Erro ao fazer login. Tente novamente.');
      } finally {
        setLoading(false);
      }
      return;
    }

    // Validação cliente
    if (!clientCode || !password) {
      setError("Preencha o código de cliente e a senha.");
      return;
    }

  
    const cleanCode = clientCode.replace(/\D/g, '');
    if (!cleanCode) {
      setError("Código de cliente inválido. Ex: 41");
      return;
    }

    setLoading(true);
    try {
      const customer = await loginCustomer(Number(cleanCode), password);

      // Salva o cliente no sessionStorage para uso nas outras páginas
      sessionStorage.setItem('customer', JSON.stringify(customer));

      navigate("/catalog");
    } catch (err: any) {
      const message = err.response?.data?.message;
      if (message === 'Código de cliente não encontrado') {
        setError('Código de cliente não encontrado.');
      } else if (message === 'Senha incorreta') {
        setError('Senha incorreta.');
      } else if (message === 'Esta conta está inativa') {
        setError('Esta conta está inativa. Entre em contato com o suporte.');
      } else {
        setError('Erro ao fazer login. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={loginStyles.loginPage}>
      <div className={loginStyles.loginCard}>

        <h1 className={loginStyles.loginTitle}>Login</h1>
        <p className={loginStyles.loginSubtitle}>Entre para continuar suas compras</p>

        <p className={loginStyles.fieldLabel}>Tipo de usuário</p>
        <select
          className={loginStyles.loginInput}
          value={userType}
          onChange={(e) => setUserType(e.target.value as UserType)}
        >
          <option value="Customer">Cliente</option>
          <option value="Admin">Administrador</option>
        </select>

        {userType === "Customer" && (
          <button
            className={loginStyles.registerLink}
            onClick={() => navigate("/cadastro")}
          >
            Não possui conta? Clique aqui para se cadastrar.
          </button>
        )}

        {userType === "Customer" ? (
          <input
            className={loginStyles.loginInput}
            type="text"
            placeholder="Código de cliente (ex:41)"
            value={clientCode}
            onChange={(e) => setClientCode(e.target.value)}
          />
        ) : (
          <input
            className={loginStyles.loginInput}
            type="text"
            placeholder="Usuário"
            value={clientCode}
            onChange={(e) => setClientCode(e.target.value)}
          />
        )}

        <div className={loginStyles.passwordFieldWrapper}>
          <input
            className={loginStyles.loginInput}
            type={showPassword ? "text" : "password"}
            placeholder="Senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="button"
            className={loginStyles.passwordToggleButton}
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? "🙈" : "👁️"}
          </button>
        </div>

        {error && <p className={loginStyles.errorMessage}>{error}</p>}

        <button
          className={loginStyles.loginButton}
          onClick={handleLogin}
          disabled={loading}
        >
          {loading ? 'Entrando...' : 'Entrar'}
        </button>

      </div>
    </div>
  );
}

export default Login;
