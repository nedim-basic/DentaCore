import express from "express";
import cors from "cors";
import path from "node:path";
import dotenv from "dotenv";

import prisma from "./src/config/prisma.js";

import pacijentiRoutes from "./src/routes/pacijentiRoute.js";
import profilRoutes from "./src/routes/profilRoute.js";
import authRoutes from "./src/routes/authRoute.js";
import dashboardRoute from "./src/routes/dashboardRoute.js";
import terminiRoutes from "./src/routes/terminiRoute.js";
import korisniciRoutes from "./src/routes/korisniciRoute.js";
import uslugeRoutes from "./src/routes/uslugeRoute.js";
import zaliheRoutes from "./src/routes/zaliheRoute.js";
import proizvodjaciRoutes from "./src/routes/proizvodjaciRoute.js";
import finansijeRoutes from "./src/routes/finansijeRoute.js";
import preglediRoutes from "./src/routes/preglediRoute.js";
import inventureRoutes from "./src/routes/inventureRoute.js";
import zaposleniciRoutes from "./src/routes/zaposleniciRoute.js";
import medicinskiKartoniRoutes from "./src/routes/medicinskiKartoniRoute.js";

const app = express();
dotenv.config();

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

app.get("/", (req, res) => {
  res.json({
    message: "DentaCore API is working! Nedim",
  });
});

// Test SQL Server konekcije
async function testDatabaseConnection() {
  try {
    await prisma.$connect();

    console.log("================================");
    console.log("SQL SERVER CONNECTION: SUCCESS");
    console.log("Prisma Client: Connected");
    console.log("================================");
  } catch (error) {
    console.error("SQL SERVER CONNECTION: FAILED");
    console.error(error.message);
  }
}

testDatabaseConnection();

app.use("/api/pacijenti", pacijentiRoutes);
app.use("/api/termini", terminiRoutes);
app.use("/api/usluge", uslugeRoutes);
app.use("/api/zalihe", zaliheRoutes);
app.use("/api/inventure", inventureRoutes);
app.use("/api/zaposlenici", zaposleniciRoutes);
app.use("/api/medicinski-kartoni", medicinskiKartoniRoutes);
app.use("/api/profil", profilRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoute);
app.use("/api/korisnici", korisniciRoutes);
app.use("/api/proizvodjaci", proizvodjaciRoutes);
app.use("/api/finansije", finansijeRoutes);
app.use("/api/pregledi", preglediRoutes);

app.get("/api/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1 AS result`;

    res.status(200).json({
      status: "OK",
      database: "Connected",
      message: "DentaCore API is working!",
    });
  } catch (error) {
    res.status(500).json({
      status: "ERROR",
      database: "Disconnected",
      message: error.message,
    });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
