import knex, { Knex } from 'knex';
import path from 'path';
import fs from 'fs';

const dbDir = path.resolve(process.cwd(), 'server');
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

const dbPath = path.join(dbDir, 'database.sqlite');

export const db: Knex = knex({
  client: 'better-sqlite3',
  connection: { filename: dbPath },
  useNullAsDefault: true,
  pool: { min: 1, max: 1 },
});

export async function initDatabase() {
  const exists = fs.existsSync(dbPath);

  await db.schema.hasTable('users').then(async (has) => {
    if (!has) {
      await db.schema.createTable('users', (t) => {
        t.increments('id').primary();
        t.string('email').notNullable().unique();
        t.string('password').notNullable();
        t.string('role').notNullable().defaultTo('customer');
        t.timestamp('created_at').defaultTo(db.fn.now());
      });
    }
  });

  await db.schema.hasTable('products').then(async (has) => {
    if (!has) {
      await db.schema.createTable('products', (t) => {
        t.increments('id').primary();
        t.string('name').notNullable();
        t.text('description').notNullable();
        t.decimal('price', 10, 2).notNullable();
        t.integer('stock_quantity').notNullable().defaultTo(0);
        t.string('image_url').notNullable();
        t.string('category').notNullable().defaultTo('General');
        t.timestamp('created_at').defaultTo(db.fn.now());
      });
    }
  });

  await db.schema.hasTable('orders').then(async (has) => {
    if (!has) {
      await db.schema.createTable('orders', (t) => {
        t.increments('id').primary();
        t.integer('user_id').notNullable();
        t.timestamp('order_date').defaultTo(db.fn.now());
        t.decimal('total_amount', 10, 2).notNullable();
        t.string('status').notNullable().defaultTo('pending');
        t.text('items').notNullable();
        t.foreign('user_id').references('id').inTable('users');
      });
    }
  });

  if (!exists) {
    await seedDatabase();
  } else {
    const count = await db('products').count('id as n').first();
    if (!count || Number(count.n) === 0) await seedDatabase();
    const userCount = await db('users').count('id as n').first();
    if (!userCount || Number(userCount.n) === 0) await seedAdmin();
  }
}

async function seedAdmin() {
  const bcrypt = await import('bcryptjs');
  const hash = bcrypt.hashSync('admin123', 10);
  await db('users').insert({ email: 'admin@shopwave.com', password: hash, role: 'admin' });
}

async function seedDatabase() {
  await seedAdmin();

  const products = [
    {
      name: 'Aurora Wireless Headphones',
      description: 'Immersive over-ear headphones with active noise cancellation, 40-hour battery life, and plush memory-foam earcups for all-day comfort.',
      price: 249.99,
      stock_quantity: 25,
      image_url: 'https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?auto=compress&cs=tinysrgb&w=800',
      category: 'Audio',
    },
    {
      name: 'Nimbus Mechanical Keyboard',
      description: 'Hot-swappable 75% mechanical keyboard with PBT keycaps, per-key RGB lighting, and a CNC aluminum frame for a premium typing feel.',
      price: 159.0,
      stock_quantity: 40,
      image_url: 'https://images.pexels.com/photos/2115256/pexels-photo-2115256.jpeg?auto=compress&cs=tinysrgb&w=800',
      category: 'Peripherals',
    },
    {
      name: 'Pulse Smartwatch Series 7',
      description: 'Track workouts, sleep, and heart rate with a bright always-on AMOLED display, GPS, and 7-day battery life in a lightweight titanium case.',
      price: 329.5,
      stock_quantity: 18,
      image_url: 'https://images.pexels.com/photos/437037/pexels-photo-437037.jpeg?auto=compress&cs=tinysrgb&w=800',
      category: 'Wearables',
    },
    {
      name: 'Vista 4K Action Camera',
      description: 'Waterproof 4K60 action camera with electronic stabilization, dual displays, and a rugged design built for any adventure.',
      price: 199.99,
      stock_quantity: 30,
      image_url: 'https://images.pexels.com/photos/90946/pexels-photo-90946.jpeg?auto=compress&cs=tinysrgb&w=800',
      category: 'Cameras',
    },
    {
      name: 'Lumina Desk Lamp',
      description: 'Adjustable LED desk lamp with warm and cool lighting modes, USB charging port, and a sleek minimalist design perfect for any workspace.',
      price: 79.99,
      stock_quantity: 60,
      image_url: 'https://images.pexels.com/photos/1112598/pexels-photo-1112598.jpeg?auto=compress&cs=tinysrgb&w=800',
      category: 'Home',
    },
    {
      name: 'Trailblaze Backpack 30L',
      description: 'Durable 30-liter hiking backpack with a ventilated back panel, rain cover, and multiple compartments for organized outdoor adventures.',
      price: 119.0,
      stock_quantity: 45,
      image_url: 'https://images.pexels.com/photos/290523/pexels-photo-290523.jpeg?auto=compress&cs=tinysrgb&w=800',
      category: 'Outdoor',
    },
    {
      name: 'EcoFlow Ceramic Mug Set',
      description: 'Set of four handcrafted ceramic mugs with a matte finish and ergonomic handle, perfect for your morning coffee or tea ritual.',
      price: 39.99,
      stock_quantity: 100,
      image_url: 'https://images.pexels.com/photos/302899/pexels-photo-302899.jpeg?auto=compress&cs=tinysrgb&w=800',
      category: 'Home',
    },
    {
      name: 'Apex Gaming Mouse',
      description: 'Ultralight 58g gaming mouse with a 26K DPI optical sensor, optical switches, and 90-hour battery life for competitive play.',
      price: 89.99,
      stock_quantity: 55,
      image_url: 'https://images.pexels.com/photos/2115250/pexels-photo-2115250.jpeg?auto=compress&cs=tinysrgb&w=800',
      category: 'Peripherals',
    },
    {
      name: 'Horizon Portable Speaker',
      description: 'Waterproof Bluetooth speaker with 360-degree sound, 24-hour playback, and a rugged exterior built for both indoor and outdoor use.',
      price: 129.99,
      stock_quantity: 35,
      image_url: 'https://images.pexels.com/photos/1279107/pexels-photo-1279107.jpeg?auto=compress&cs=tinysrgb&w=800',
      category: 'Audio',
    },
    {
      name: 'Zenith Yoga Mat Pro',
      description: 'Extra-thick 6mm eco-friendly yoga mat with non-slip texture, alignment lines, and a carrying strap for studio or home practice.',
      price: 49.99,
      stock_quantity: 80,
      image_url: 'https://images.pexels.com/photos/3822622/pexels-photo-3822622.jpeg?auto=compress&cs=tinysrgb&w=800',
      category: 'Fitness',
    },
  ];

  await db('products').insert(products);
  console.log(`[db] Seeded ${products.length} products and admin user`);
}
