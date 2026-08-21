import { Routes, Route } from 'react-router-dom';
import Catalog from './pages/Catalog';
import Admin from './pages/Admin';
import Register from './pages/Register';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Account from './pages/Account';
import BookDetails from './pages/BookDetails';
import Login from './pages/Login';
import Order from './pages/Order';
import MyOrders from './pages/MyOrders';
import Navbar from './components/Navbar';

function App() {
  return (
    <div>
      <Navbar />
      <Routes>
        <Route path="/" element={<Catalog />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/cadastro" element={<Register />} />
        <Route path="/carrinho" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/conta" element={<Account />} />
        <Route path="/livro/:id" element={<BookDetails />} />
        <Route path="/login" element={<Login />} />
        <Route path="/pedido/:id" element={<Order />} />
        <Route path="/meus-pedidos" element={<MyOrders />} />
      </Routes>
    </div>
  );
}

export default App;