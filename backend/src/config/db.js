const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");

const caPath = path.resolve(
  process.cwd(),
  process.env.DB_SSL_CA
);

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,

  port: Number(process.env.DB_PORT),

  ssl: {
    minVersion: "TLSv1.2",
    rejectUnauthorized: true,
    ca: fs.readFileSync(caPath, "utf8"),
  },

  waitForConnections: true,

  connectionLimit: 10,

  queueLimit: 0,

  enableKeepAlive: true,

  keepAliveInitialDelay: 0,

  decimalNumbers: true,

  timezone: "Z",
});

pool.on?.("error", (error) => {
  console.error(
    "MySQL Pool Error:",
    error
  );
});

async function testConnection() {
  try {
    const [rows] = await pool.query(
      "SELECT 1"
    );

    console.log(
      "Database connected successfully"
    );
  } catch (error) {
    console.error(
      "Database connection failed:",
      error
    );
  }
}

module.exports = {
  pool,
  testConnection,
};