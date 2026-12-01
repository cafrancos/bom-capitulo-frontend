import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { BrowserRouter } from 'react-router-dom';
import { CartProvider } from "./context/CartProvider.tsx";
import { BooksProvider } from "./context/BooksProvider.tsx";


createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <BooksProvider>
        <CartProvider>
          <App />
        </CartProvider>
      </BooksProvider>
    </BrowserRouter>
  </StrictMode>
);
