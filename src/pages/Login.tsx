
import {useState} from "react";
import { useNavigate } from "react-router-dom";
import loginStyles from "../styles/Login.module.css";


function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const navigate = useNavigate();

    function handleLogin(){
        if(!email || !password){
            alert("Preencha e-mail e senha");
            return;
        }
        navigate("/");
    }

    return(
        <div className={loginStyles.loginPage}>
            <div className={loginStyles.loginCard}>
                <h3 className ={loginStyles.loginTitle}>Login</h3>
                <input
                    className={loginStyles.loginInput}
                    type="email"
                    placeholder="E-mail"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    />
                
                <input
                    className={loginStyles.loginInput}
                    type ="password"
                    placeholder="Senha"
                    value ={password}
                    onChange={(e) => setPassword(e.target.value)}
                />

                <button className={loginStyles.loginButton} onClick ={handleLogin}>
                    Entrar
                </button>

            </div>
        </div>
    )
}
export default Login;   