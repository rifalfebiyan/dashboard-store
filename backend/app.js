require('dotenv').config({ override: true });
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Setup DB connection pool
const dbConfig = {
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_DATABASE || 'store_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

if (process.env.DB_SOCKET_PATH) {
  dbConfig.socketPath = process.env.DB_SOCKET_PATH;
} else {
  dbConfig.host = process.env.DB_HOST || 'localhost';
  dbConfig.port = process.env.DB_PORT || 3306;
}

const pool = mysql.createPool(dbConfig);

app.get('/api/dashboard', async (req, res) => {
  try {
    const [products] = await pool.query(`
      SELECT p.id, p.name, p.price, p.category_id, s.quantity as stock
      FROM products p
      JOIN stocks s ON p.id = s.product_id
    `);

    const [purchases] = await pool.query(`
      SELECT pu.id, pu.transaction_id, p.name as product_name, pu.quantity, pu.total_price, pu.status, pu.created_at
      FROM purchases pu
      JOIN products p ON pu.product_id = p.id
      ORDER BY pu.created_at DESC
    `);

    const [categories] = await pool.query(`
      SELECT * FROM categories ORDER BY id ASC
    `);
    
    // Calculate stats
    const totalRevenue = purchases.filter(p => p.status === 'COMPLETED').reduce((sum, p) => sum + parseFloat(p.total_price), 0);
    const totalOrders = purchases.filter(p => p.status === 'COMPLETED').length;
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    const itemsInStock = products.reduce((sum, p) => sum + p.stock, 0);

    res.json({ 
      products, 
      purchases,
      categories,
      stats: {
        totalRevenue,
        totalOrders,
        avgOrderValue,
        itemsInStock
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.post('/api/purchases', async (req, res) => {
  const { product_id, quantity } = req.body;
  const qty = parseInt(quantity, 10);
  
  if (!product_id || isNaN(qty) || qty <= 0) {
    return res.status(400).json({ error: 'Invalid input' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // Check stock
    const [stockRows] = await connection.query('SELECT quantity FROM stocks WHERE product_id = ? FOR UPDATE', [product_id]);
    const currentStock = stockRows[0]?.quantity || 0;

    if (currentStock < qty) {
      await connection.rollback();
      return res.status(400).json({ error: 'Insufficient stock' });
    }

    // Get product price
    const [productRows] = await connection.query('SELECT price FROM products WHERE id = ?', [product_id]);
    const price = productRows[0]?.price || 0;
    const total_price = price * qty;

    // Deduct stock
    await connection.query('UPDATE stocks SET quantity = quantity - ? WHERE product_id = ?', [qty, product_id]);

    // Generate transaction_id
    const transaction_id = 'TX-' + Math.floor(100000 + Math.random() * 900000);

    // Insert purchase
    await connection.query('INSERT INTO purchases (transaction_id, product_id, quantity, total_price, status) VALUES (?, ?, ?, ?, ?)', [transaction_id, product_id, qty, total_price, 'COMPLETED']);

    await connection.commit();
    res.json({ success: true, message: 'Purchase successful', transaction_id });
  } catch (error) {
    await connection.rollback();
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  } finally {
    connection.release();
  }
});

app.post('/api/purchases/bulk', async (req, res) => {
  const { items } = req.body;
  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Invalid input' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // Generate shared transaction_id
    const transaction_id = 'TX-' + Math.floor(100000 + Math.random() * 900000);

    for (const item of items) {
      const product_id = item.product_id;
      const qty = parseInt(item.quantity, 10);

      if (!product_id || isNaN(qty) || qty <= 0) {
        await connection.rollback();
        return res.status(400).json({ error: 'Invalid item quantity' });
      }

      // Check stock
      const [stockRows] = await connection.query('SELECT quantity FROM stocks WHERE product_id = ? FOR UPDATE', [product_id]);
      const currentStock = stockRows[0]?.quantity || 0;

      if (currentStock < qty) {
        await connection.rollback();
        const [productRows] = await connection.query('SELECT name FROM products WHERE id = ?', [product_id]);
        const productName = productRows[0]?.name || `Product ID ${product_id}`;
        return res.status(400).json({ error: `Stok tidak mencukupi untuk ${productName}` });
      }

      // Get price
      const [productRows] = await connection.query('SELECT price FROM products WHERE id = ?', [product_id]);
      const price = productRows[0]?.price || 0;
      const total_price = price * qty;

      // Deduct stock
      await connection.query('UPDATE stocks SET quantity = quantity - ? WHERE product_id = ?', [qty, product_id]);

      // Insert purchase record with transaction_id
      await connection.query('INSERT INTO purchases (transaction_id, product_id, quantity, total_price, status) VALUES (?, ?, ?, ?, ?)', [transaction_id, product_id, qty, total_price, 'COMPLETED']);
    }

    await connection.commit();
    res.json({ success: true, message: 'Bulk purchase successful', transaction_id });
  } catch (error) {
    await connection.rollback();
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  } finally {
    connection.release();
  }
});

app.post('/api/purchases/cancel-transaction/:transaction_id', async (req, res) => {
  const { transaction_id } = req.params;

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [purchases] = await connection.query('SELECT id, product_id, quantity, status FROM purchases WHERE transaction_id = ? FOR UPDATE', [transaction_id]);

    if (purchases.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Transaction not found' });
    }

    const alreadyCancelled = purchases.every(p => p.status === 'CANCELLED');
    if (alreadyCancelled) {
      await connection.rollback();
      return res.status(400).json({ error: 'Transaction is already cancelled' });
    }

    // Update status to CANCELLED
    await connection.query('UPDATE purchases SET status = "CANCELLED" WHERE transaction_id = ?', [transaction_id]);

    // Restore stock
    for (const purchase of purchases) {
      if (purchase.status !== 'CANCELLED') {
        await connection.query('UPDATE stocks SET quantity = quantity + ? WHERE product_id = ?', [purchase.quantity, purchase.product_id]);
      }
    }

    await connection.commit();
    res.json({ success: true, message: 'Transaction cancelled successfully' });
  } catch (error) {
    await connection.rollback();
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  } finally {
    connection.release();
  }
});

// --- Categories Endpoints ---
app.get('/api/categories', async (req, res) => {
  try {
    const [categories] = await pool.query('SELECT * FROM categories ORDER BY id ASC');
    res.json({ categories });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.post('/api/categories', async (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });

  try {
    await pool.query('INSERT INTO categories (name, description) VALUES (?, ?)', [name, description]);
    res.json({ success: true, message: 'Category created' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.put('/api/categories/:id', async (req, res) => {
  const { name, description } = req.body;
  const { id } = req.params;
  if (!name) return res.status(400).json({ error: 'Name is required' });

  try {
    await pool.query('UPDATE categories SET name = ?, description = ? WHERE id = ?', [name, description, id]);
    res.json({ success: true, message: 'Category updated' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.delete('/api/categories/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM categories WHERE id = ?', [id]);
    res.json({ success: true, message: 'Category deleted' });
  } catch (error) {
    console.error(error);
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      res.status(400).json({ error: 'Cannot delete category that is used by products.' });
    } else {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }
});

// --- Products Endpoints ---
app.get('/api/products', async (req, res) => {
  try {
    const query = `
      SELECT p.*, c.name as category_name 
      FROM products p 
      LEFT JOIN categories c ON p.category_id = c.id 
      ORDER BY p.id DESC
    `;
    const [products] = await pool.query(query);
    res.json({ products });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.post('/api/products', async (req, res) => {
  const { name, price, category_id } = req.body;
  if (!name || isNaN(price)) return res.status(400).json({ error: 'Invalid input' });

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const catId = category_id ? category_id : null;
    const [result] = await connection.query('INSERT INTO products (name, price, category_id) VALUES (?, ?, ?)', [name, price, catId]);
    const productId = result.insertId;
    await connection.query('INSERT INTO stocks (product_id, quantity) VALUES (?, 0)', [productId]);
    await connection.commit();
    res.json({ success: true, message: 'Product created' });
  } catch (error) {
    await connection.rollback();
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  } finally {
    connection.release();
  }
});

app.put('/api/products/:id', async (req, res) => {
  const { name, price, category_id } = req.body;
  const { id } = req.params;
  if (!name || isNaN(price)) return res.status(400).json({ error: 'Invalid input' });

  try {
    const catId = category_id ? category_id : null;
    await pool.query('UPDATE products SET name = ?, price = ?, category_id = ? WHERE id = ?', [name, price, catId, id]);
    res.json({ success: true, message: 'Product updated' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.delete('/api/products/:id', async (req, res) => {
  const { id } = req.params;
  
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    // Delete stock first (foreign key constraint)
    await connection.query('DELETE FROM stocks WHERE product_id = ?', [id]);
    await connection.query('DELETE FROM products WHERE id = ?', [id]);
    await connection.commit();
    res.json({ success: true, message: 'Product deleted' });
  } catch (error) {
    await connection.rollback();
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  } finally {
    connection.release();
  }
});

app.post('/api/stocks/add', async (req, res) => {
  const { product_id, quantity } = req.body;
  const qty = parseInt(quantity, 10);
  if (!product_id || isNaN(qty) || qty <= 0) return res.status(400).json({ error: 'Invalid input' });

  try {
    await pool.query('UPDATE stocks SET quantity = quantity + ? WHERE product_id = ?', [qty, product_id]);
    res.json({ success: true, message: 'Stock added successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.put('/api/stocks/:product_id', async (req, res) => {
  const { product_id } = req.params;
  const { quantity } = req.body;
  const qty = parseInt(quantity, 10);
  if (isNaN(qty) || qty < 0) return res.status(400).json({ error: 'Invalid quantity' });

  try {
    await pool.query('UPDATE stocks SET quantity = ? WHERE product_id = ?', [qty, product_id]);
    res.json({ success: true, message: 'Stock updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.listen(port, () => {
  console.log(`Admin backend API listening at http://localhost:${port}`);
});
