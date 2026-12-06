import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import { BottomNav } from './components/BottomNav';
import { LoadingScreen } from './components/StateViews';
import { StoreProvider, useStore } from './context/StoreContext';
import { AdminPage } from './pages/AdminPage';
import { CartPage } from './pages/CartPage';
import { ItemPage } from './pages/ItemPage';
import { MenuPage } from './pages/MenuPage';
import { OrderDetailPage } from './pages/OrderDetailPage';
import { OrdersPage } from './pages/OrdersPage';

function AnimatedRoutes() {
  const location = useLocation();
  const { user, authLoading } = useStore();

  if (authLoading) {
    return <LoadingScreen />;
  }

  return (
    <div key={location.pathname} className="page-enter">
      <Routes location={location}>
        <Route path="/" element={<MenuPage />} />
        <Route path="/item/:id" element={<ItemPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/orders/:id" element={<OrderDetailPage />} />
        {user?.isAdmin && (
          <>
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/admin/menu" element={<AdminPage />} />
          </>
        )}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <div className="app">
          <AnimatedRoutes />
          <BottomNav />
        </div>
      </StoreProvider>
    </BrowserRouter>
  );
}

export default App;
