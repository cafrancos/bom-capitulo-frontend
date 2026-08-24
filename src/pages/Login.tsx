import { useState } from "react";
import { useNavigate } from "react-router-dom";
import loginStyles from "../styles/Login.module.css";
import type { UserType } from "../types/login/User";

function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [userType, setUserType] = useState<UserType>("Customer");
    const [showModal, setShowModal] = useState(false);

    const navigate = useNavigate();

    function handleLogin() {
    if (!email || !password) {
        setShowModal(true);
        return;
    }
    if (userType === "Admin") {
        navigate("/admin");
    } else {
        navigate("/catalog");
    }
}

    function handleRegister() {
        
        navigate("/cadastro");
    }

    return (
        <div className={loginStyles.loginPage}>

            <div className={loginStyles.loginCard}>

                <h3 className={loginStyles.loginTitle}>
                    Login
                </h3>

                <p>Selecione o tipo de usuário</p>

                <select
                    className={loginStyles.loginInput}
                    value={userType}
                    onChange={(e) => setUserType(e.target.value as UserType)}
                    >
                    <option className={loginStyles.loginOption} value="Customer">Cliente</option>
                    <option className={loginStyles.loginOption} value="Admin">Administrador</option>
                </select>
                {userType === "Customer" && (
                    <button className={loginStyles.loginButton} onClick={handleRegister}>
                        Não possui conta? Clique aqui para se cadastrar.
                    </button>
                )}

                <input
                    className={loginStyles.loginInput}
                    type="email"
                    placeholder="E-mail"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />

                <input
                    className={loginStyles.loginInput}
                    type="password"
                    placeholder="Senha"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />

                <button
                    className={loginStyles.loginButton}
                    onClick={handleLogin}
                >
                    Entrar
                </button>

            </div>

            {showModal && (
                <div className={loginStyles.modalOverlay}>

                    <div className={loginStyles.modal}>

                        <h3>Atenção</h3>

                        <p>
                            Preencha o e-mail e a senha.
                        </p>

                        <button
                            className={loginStyles.modalButton}
                            onClick={() => setShowModal(false)}
                        >
                            OK
                        </button>

                    </div>

                </div>
            )}

        </div>
    );
}

export default Login;