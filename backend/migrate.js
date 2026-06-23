require('dotenv').config({ override: true });
const mysql = require('mysql2/promise');

async function migrate() {
  try {
    const dbConfig = {
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_DATABASE || 'store_db'
    };

    if (process.env.DB_SOCKET_PATH) {
      dbConfig.socketPath = process.env.DB_SOCKET_PATH;
    } else {
      dbConfig.host = process.env.DB_HOST || 'localhost';
      dbConfig.port = process.env.DB_PORT || 3306;
    }

    const db = await mysql.createConnection(dbConfig);

    console.log('Connected. Running migrations...');

    await db.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT
      )
    `);
    console.log('Created categories table.');

    // Add initial categories
    await db.query(`INSERT IGNORE INTO categories (id, name, description) VALUES 
      (1, 'Electronics', 'Gadgets and electronic devices'),
      (2, 'Apparel', 'Clothing and fashion'),
      (3, 'Home & Garden', 'Home appliances and garden tools')
    `);
    console.log('Inserted default categories.');

    try {
      await db.query(`ALTER TABLE products ADD COLUMN category_id INT NULL`);
      await db.query(`ALTER TABLE products ADD CONSTRAINT fk_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL`);
      console.log('Added category_id to products.');
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log('category_id already exists on products.');
      } else {
        console.error('Error adding category_id:', e.message);
      }
    }

    // Assign existing products to category 1 (Electronics) as fallback
    await db.query(`UPDATE products SET category_id = 1 WHERE category_id IS NULL`);
    console.log('Assigned existing products to default category.');

    await db.end();
    console.log('Migration complete!');
  } catch (error) {
    console.error('Migration failed:', error);
  }
}

migrate();
