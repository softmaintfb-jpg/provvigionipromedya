import mysql from 'mysql2/promise';

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'provvigionipromedya',
  waitForConnections: true,
  connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT || '20'), // Aumentato
  queueLimit: 0,
  charset: 'utf8mb4',
  timezone: '+00:00',
  connectTimeout: 60000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
  // Parametri aggiuntivi per connessioni lunghe
  maxIdle: 10,
  idleTimeout: 60000,
  multipleStatements: false,
});

// Event listeners per debug
pool.on('connection', (connection) => {
  console.log('🔗 Nuova connessione al pool');
  connection.on('error', (err) => {
    console.error('❌ Errore connessione pool:', err);
  });
});

pool.on('release', () => {
  console.log('🔓 Connessione rilasciata al pool');
});

export default pool;

export async function testConnection(): Promise<boolean> {
  try {
    const connection = await pool.getConnection();
    await connection.ping();
    console.log('✓ Database connesso con successo');
    connection.release();
    return true;
  } catch (error: any) {
    console.error('✗ Errore connessione database:', error.message);
    return false;
  }
}
