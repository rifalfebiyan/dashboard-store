require('dotenv').config({ override: true });
const mysql = require('mysql2/promise');

async function seed() {
  try {
    const rootConfig = {
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || ''
    };

    if (process.env.DB_SOCKET_PATH) {
      rootConfig.socketPath = process.env.DB_SOCKET_PATH;
    } else {
      rootConfig.host = process.env.DB_HOST || 'localhost';
      rootConfig.port = process.env.DB_PORT || 3306;
    }

    // Connect without database to create it if it doesn't exist
    const connection = await mysql.createConnection(rootConfig);

    const dbName = process.env.DB_DATABASE || 'store_db';
    await connection.query(`CREATE DATABASE IF NOT EXISTS ${dbName}`);
    console.log(`Database ${dbName} ensured.`);
    await connection.end();

    // Reconnect with database selected
    const dbConfig = { ...rootConfig, database: dbName };
    const db = await mysql.createConnection(dbConfig);

    console.log('Connected to store_db. Cleaning up old tables...');

    // Drop tables to start fresh with new IKEA schema
    await db.query('SET FOREIGN_KEY_CHECKS = 0');
    await db.query('DROP TABLE IF EXISTS purchases');
    await db.query('DROP TABLE IF EXISTS stocks');
    await db.query('DROP TABLE IF EXISTS products');
    await db.query('DROP TABLE IF EXISTS categories');
    await db.query('SET FOREIGN_KEY_CHECKS = 1');

    console.log('Creating tables...');

    await db.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        category_id INT,
        name VARCHAR(255) NOT NULL,
        price DECIMAL(10,2) NOT NULL,
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS stocks (
        id INT AUTO_INCREMENT PRIMARY KEY,
        product_id INT NOT NULL,
        quantity INT NOT NULL DEFAULT 0,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS purchases (
        id INT AUTO_INCREMENT PRIMARY KEY,
        transaction_id VARCHAR(50) NOT NULL,
        product_id INT NOT NULL,
        quantity INT NOT NULL,
        total_price DECIMAL(10,2) NOT NULL,
        status ENUM('COMPLETED', 'CANCELLED') DEFAULT 'COMPLETED',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      )
    `);

    console.log('Seeding IKEA dummy data...');
    
    // Seed Categories
    const categories = [
      ['Ruang Tamu', 'Sofa, meja tamu, rak TV, dan kursi santai'],
      ['Kamar Tidur', 'Ranjang, kasur, lemari pakaian, dan meja rias'],
      ['Dapur & Makan', 'Kabinet dapur, meja makan, dan peralatan masak'],
      ['Kamar Mandi', 'Wastafel, kabinet cermin, dan rak handuk'],
      ['Pencahayaan', 'Lampu gantung, lampu meja, dan lampu lantai']
    ];

    const categoryIds = [];
    for (const cat of categories) {
      const [result] = await db.query('INSERT INTO categories (name, description) VALUES (?, ?)', cat);
      categoryIds.push(result.insertId);
    }

    // Seed Products
    const products = [
      // Ruang Tamu (0)
      [categoryIds[0], 'Sofa 3 Dudukan KIVIK', 6500000],
      [categoryIds[0], 'Meja Tamu LACK', 399000],
      [categoryIds[0], 'Rak Buku BILLY', 999000],
      [categoryIds[0], 'Kabinet TV BESTÅ', 2500000],
      [categoryIds[0], 'Kursi Santai POÄNG', 1499000],
      
      // Kamar Tidur (1)
      [categoryIds[1], 'Rangka Tempat Tidur MALM', 3500000],
      [categoryIds[1], 'Kasur Pegas HÖVÅG', 4200000],
      [categoryIds[1], 'Lemari Pakaian PAX', 8500000],
      [categoryIds[1], 'Meja Rias MALM', 1800000],
      
      // Dapur & Makan (2)
      [categoryIds[2], 'Meja Makan JOKKMOKK', 2100000],
      [categoryIds[2], 'Kabinet Dapur METOD', 3400000],
      [categoryIds[2], 'Set Pisau 3 Buah', 150000],
      
      // Kamar Mandi (3)
      [categoryIds[3], 'Wastafel & Kabinet GODMORGON', 4500000],
      [categoryIds[3], 'Rak Handuk VESKEN', 199000],
      [categoryIds[3], 'Kabinet Cermin ENHET', 850000],
      
      // Pencahayaan (4)
      [categoryIds[4], 'Lampu Gantung HEKTAR', 599000],
      [categoryIds[4], 'Lampu Lantai TERTIAL', 250000],
      [categoryIds[4], 'Lampu Meja Kerja ARÖD', 799000]
    ];

    for (let i = 0; i < products.length; i++) {
      const [result] = await db.query('INSERT INTO products (category_id, name, price) VALUES (?, ?, ?)', products[i]);
      const productId = result.insertId;
      // Insert stock for each product (random between 10 and 150)
      const stockQty = Math.floor(Math.random() * 140) + 10;
      await db.query('INSERT INTO stocks (product_id, quantity) VALUES (?, ?)', [productId, stockQty]);
    }

    // Seed some purchases grouped by transaction_id
    console.log('Seeding dummy purchases grouped by transaction_id...');
    const transactionCount = 15;
    for (let t = 0; t < transactionCount; t++) {
      const transactionId = 'TX-' + Math.floor(100000 + Math.random() * 900000);
      const status = Math.random() > 0.85 ? 'CANCELLED' : 'COMPLETED';
      
      // Random date within the last 30 days
      const dateOffset = Math.floor(Math.random() * 30 * 24 * 60 * 60 * 1000);
      const randomDate = new Date(Date.now() - dateOffset).toISOString().slice(0, 19).replace('T', ' ');
      
      // Select 1 to 3 random products for this transaction
      const itemCount = Math.floor(Math.random() * 3) + 1;
      const selectedIndices = [];
      while (selectedIndices.length < itemCount) {
        const idx = Math.floor(Math.random() * products.length);
        if (!selectedIndices.includes(idx)) selectedIndices.push(idx);
      }
      
      for (const idx of selectedIndices) {
        const productId = idx + 1;
        const price = products[idx][2];
        const pQty = Math.floor(Math.random() * 3) + 1;
        const pTotal = pQty * price;
        
        await db.query(
          'INSERT INTO purchases (transaction_id, product_id, quantity, total_price, status, created_at) VALUES (?, ?, ?, ?, ?, ?)', 
          [transactionId, productId, pQty, pTotal, status, randomDate]
        );
      }
    }
    
    console.log('IKEA dummy products, categories, stocks, and purchases seeded successfully.');

    await db.end();
    console.log('Done!');
  } catch (error) {
    console.error('Error seeding database:', error);
  }
}

seed();
