import { useCart } from "../hooks/useCart";
import navbarStyles from '../styles/navbar.module.css';
import { Link, useNavigate } from 'react-router-dom';

function Navbar(){
    const { items } = useCart();
    const itemCount = items.reduce((sum, item) => sum + item.quantity,0);
    const navigate = useNavigate();

    return(
        <nav className={navbarStyles.navbar}>
            <Link className={navbarStyles.navLink} to="/catalog">Catálogo</Link>
            <Link className={navbarStyles.navLink} to="/carrinho">Carrinho ({itemCount})</Link>
            <Link className={navbarStyles.navLink} to="/meus-pedidos">Meus Pedidos</Link>
            <Link className={navbarStyles.navLink} to="/conta">Minha Conta</Link>
            <button className={navbarStyles.logoutButton} onClick={() => navigate("/")}>
                Sair
            </button>
        </nav>
    )
}

export default Navbar;