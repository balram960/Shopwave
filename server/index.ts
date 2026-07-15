import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import { db, initDatabase } from './db.js';
import { generateToken, authMiddleware, adminMiddleware, AuthRequest } from './auth.js';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// --- Auth Routes ---

app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const existing = await db('users').where({ email }).first();
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const hash = bcrypt.hashSync(password, 10);
    const [id] = await db('users').insert({ email, password: hash, role: 'customer' });
    const user = { id, email, role: 'customer' };
    const token = generateToken(user);
    res.status(201).json({ token, user });
  } catch (err) {
    res.status(500).json({ error: 'Registration failed' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const user = await db('users').where({ email }).first();
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const valid = bcrypt.compareSync(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    const token = generateToken({ id: user.id, email: user.email, role: user.role });
    res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: 'Login failed' });
  }
});

app.get('/api/auth/me', authMiddleware, async (req: AuthRequest, res) => {
  const user = await db('users').where({ id: req.user!.id }).first();
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user: { id: user.id, email: user.email, role: user.role } });
});

// --- Product Routes ---

app.get('/api/products', async (req, res) => {
  try {
    let query = db('products').select('*');

    const { search, category, minPrice, maxPrice, sort } = req.query;

    if (search) {
      query = query.where(function () {
        this.where('name', 'like', `%${search}%`).orWhere('description', 'like', `%${search}%`);
      });
    }
    if (category && category !== 'All') {
      query = query.where('category', category as string);
    }
    if (minPrice) query = query.where('price', '>=', parseFloat(minPrice as string));
    if (maxPrice) query = query.where('price', '<=', parseFloat(maxPrice as string));

    if (sort === 'price_asc') query = query.orderBy('price', 'asc');
    else if (sort === 'price_desc') query = query.orderBy('price', 'desc');
    else if (sort === 'name') query = query.orderBy('name', 'asc');
    else if (sort === 'newest') query = query.orderBy('created_at', 'desc');
    else query = query.orderBy('id', 'asc');

    const products = await query;
    res.json({ products });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

app.get('/api/products/:id', async (req, res) => {
  try {
    const product = await db('products').where({ id: req.params.id }).first();
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json({ product });
  } catch {
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

app.get('/api/products/categories/all', async (_req, res) => {
  try {
    const rows = await db('products').distinct('category').orderBy('category');
    const categories = rows.map((r: { category: string }) => r.category);
    res.json({ categories });
  } catch {
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// --- Admin Product CRUD ---

app.post('/api/products', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { name, description, price, stock_quantity, image_url, category } = req.body;
    if (!name || !description || price == null) {
      return res.status(400).json({ error: 'Name, description, and price are required' });
    }
    const [id] = await db('products').insert({
      name,
      description,
      price,
      stock_quantity: stock_quantity ?? 0,
      image_url: image_url || '',
      category: category || 'General',
    });
    const product = await db('products').where({ id }).first();
    res.status(201).json({ product });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

app.put('/api/products/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { name, description, price, stock_quantity, image_url, category } = req.body;
    const exists = await db('products').where({ id: req.params.id }).first();
    if (!exists) return res.status(404).json({ error: 'Product not found' });

    await db('products').where({ id: req.params.id }).update({
      ...(name !== undefined && { name }),
      ...(description !== undefined && { description }),
      ...(price !== undefined && { price }),
      ...(stock_quantity !== undefined && { stock_quantity }),
      ...(image_url !== undefined && { image_url }),
      ...(category !== undefined && { category }),
    });

    const product = await db('products').where({ id: req.params.id }).first();
    res.json({ product });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

app.delete('/api/products/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const deleted = await db('products').where({ id: req.params.id }).del();
    if (!deleted) return res.status(404).json({ error: 'Product not found' });
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

// --- Order Routes ---

app.post('/api/orders', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { items, shippingAddress } = req.body;
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Order must contain at least one item' });
    }

    let total = 0;
    const orderItems = [];

    for (const item of items) {
      const product = await db('products').where({ id: item.product_id }).first();
      if (!product) return res.status(400).json({ error: `Product ${item.product_id} not found` });
      if (product.stock_quantity < item.quantity) {
        return res.status(400).json({ error: `Insufficient stock for ${product.name}` });
      }
      const lineTotal = parseFloat(product.price) * item.quantity;
      total += lineTotal;
      orderItems.push({
        product_id: product.id,
        name: product.name,
        price: parseFloat(product.price),
        quantity: item.quantity,
      });
    }

    const [orderId] = await db('orders').insert({
      user_id: req.user!.id,
      total_amount: total.toFixed(2),
      status: 'confirmed',
      items: JSON.stringify(orderItems),
      ...(shippingAddress && { /* store shipping if needed */ }),
    });

    for (const item of items) {
      await db('products').where({ id: item.product_id }).decrement('stock_quantity', item.quantity);
    }

    const order = await db('orders').where({ id: orderId }).first();
    res.status(201).json({ order: { ...order, items: orderItems } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

app.get('/api/orders', authMiddleware, async (req: AuthRequest, res) => {
  try {
    let query = db('orders').where({ user_id: req.user!.id });
    if (req.user!.role === 'admin') {
      query = db('orders');
    }
    const orders = await query.orderBy('order_date', 'desc');
    const parsed = orders.map((o: { items?: string }) => ({
      ...o,
      items: o.items ? JSON.parse(o.items) : [],
    }));
    res.json({ orders: parsed });
  } catch {
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

app.get('/api/orders/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const order = await db('orders').where({ id: req.params.id }).first();
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (order.user_id !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }
    res.json({ order: { ...order, items: order.items ? JSON.parse(order.items) : [] } });
  } catch {
    res.status(500).json({ error: 'Failed to fetch order' });
  }
});

// --- Health ---

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`[server] Express running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('[server] Failed to initialize database:', err);
    process.exit(1);
  });
