const express = require("express");
const { Pool } = require("pg");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "db_yannify",
  password: "yann",
  port: 5432,
});

pool.connect((err) => {
  if (err) {
    console.error("Gagal terhubung ke database PostgreSQL:", err.message);
  } else {
    console.log("Berhasil terhubung ke database PostgreSQL (db_music_player)");
  }
});

app.get("/api/playlist", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM playlist ORDER BY id ASC");
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res
      .status(500)
      .json({ error: "Gagal mengambil data playlist dari database" });
  }
});

app.post("/api/playlist", async (req, res) => {
  try {
    const { judul, artis, file_path, cover_path } = req.body;
    const result = await pool.query(
      "INSERT INTO playlist (judul, artis, file_path, cover_path) VALUES ($1, $2, $3, $4) RETURNING *",
      [judul, artis, file_path, cover_path],
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Gagal menambahkan lagu ke database" });
  }
});

app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
