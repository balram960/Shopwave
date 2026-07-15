import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import api from '../lib/api';
import { Product, User, CartItem } from '../types';

interface StoreContextValue {
  products: Product[];
  loading: boolean;
  cart: CartItem[];
  user: User | null;
  search: string;
  category: string;
  sortBy: string;
  setSearch: (s: string) => void;
  setCategory: (c: string) => void;
  setSortBy: (s: string) => void;
  addToCart: (product: Product, qty?: number) => void;
  removeFromCart: (productId: number) => void;
  updateQuantity: (productId: number, qty: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartTotal: number;
  cartOpen: boolean;
  setCartOpen: (b: boolean) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshProducts: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('shopwave_cart');
    return saved ? JSON.parse(saved) : [];
  });
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('shopwave_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [sortBy, setSortBy] = useState('default');
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('shopwave_cart', JSON.stringify(cart));
  }, [cart]);

  const refreshProducts = async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (search) params.search = search;
      if (category && category !== 'All') params.category = category;
      if (sortBy !== 'default') params.sort = sortBy;
      const res = await api.get('/products', { params });
      setProducts(res.data.products);
    } catch (err) {
      console.error('Failed to fetch products', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(refreshProducts, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, category, sortBy]);

  const addToCart = (product: Product, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + qty } : i
        );
      }
      return [...prev, { product, quantity: qty }];
    });
    setCartOpen(true);
  };

  const removeFromCart = (productId: number) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const updateQuantity = (productId: number, qty: number) => {
    if (qty <= 0) return removeFromCart(productId);
    setCart((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, quantity: qty } : i))
    );
  };

  const clearCart = () => setCart([]);

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const cartTotal = cart.reduce((sum, i) => sum + i.product.price * i.quantity, 0);

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('shopwave_token', res.data.token);
    localStorage.setItem('shopwave_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
  };

  const register = async (email: string, password: string) => {
    const res = await api.post('/auth/register', { email, password });
    localStorage.setItem('shopwave_token', res.data.token);
    localStorage.setItem('shopwave_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
  };

  const logout = () => {
    localStorage.removeItem('shopwave_token');
    localStorage.removeItem('shopwave_user');
    setUser(null);
  };

  return (
    <StoreContext.Provider
      value={{
        products,
        loading,
        cart,
        user,
        search,
        category,
        sortBy,
        setSearch,
        setCategory,
        setSortBy,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartCount,
        cartTotal,
        cartOpen,
        setCartOpen,
        login,
        register,
        logout,
        refreshProducts,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
