import { Link } from "react-router-dom";
import { useCart } from "../hooks/useCart";
import navbarStyles from '../styles/navbar.module.css';

function Navbar(){
    const { items } = useCart();
    const itemCount = items.reduce((sum, item) => sum + item.quantity,0);

    return(
        <nav className={navbarStyles.navbar}>
            <Link className={navbarStyles.navLink} to="/catalog">Catálogo</Link>
            <Link className={navbarStyles.navLink} to="/carrinho">Carrinho ({itemCount})</Link>
            <Link className={navbarStyles.navLink} to="/meus-pedidos">Meus Pedidos</Link>
            <Link className={navbarStyles.navLink} to="/conta">Minha Conta</Link>
            
        </nav>
    )
}

export default Navbar;