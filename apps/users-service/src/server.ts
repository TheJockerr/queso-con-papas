import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.routes";
import profileRoutes from "./routes/profile.routes";
import { openapi } from "./docs/openapi";

// Cargar .env y después .env.local (tiene precedencia, como en Next.js)
dotenv.config();
dotenv.config({ path: ".env.local", override: true });

// ===========================================================================
// STARTUP VALIDATION — Verificar variables de entorno requeridas
// El servidor NO debe arrancar en producción sin las variables críticas.
// ===========================================================================
function validateEnvironment(): void {
  const required: string[] = ["JWT_SECRET"];

  if (process.env.NODE_ENV === "production") {
    required.push("FRONTEND_URL", "BFF_URL");
  }

  const missing = required.filter((key) => !process.env[key]?.trim());

  if (missing.length > 0) {
    console.error(
      `[users-service] ❌ Missing required environment variables:\n` +
        missing.map((k) => `   - ${k}`).join("\n") +
        `\n\nAdd them to .env.local (development) or Vercel dashboard (production).\n` +
        `Server startup aborted.`,
    );
    process.exit(1);
  }
}

validateEnvironment();

// ===========================================================================
// CORS — Orígenes permitidos
// En producción, FRONTEND_URL y BFF_URL son obligatorios (validados arriba).
// En desarrollo, se permiten los puertos locales de cada servicio.
// ===========================================================================
const allowedOrigins: string[] = [
  ...(process.env.NODE_ENV !== "production"
    ? ["http://localhost:3000", "http://localhost:4000"]
    : []),
  ...[process.env.FRONTEND_URL, process.env.BFF_URL].filter(
    (o): o is string => Boolean(o),
  ),
];

const app = express();

app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : false,
    credentials: true,
  }),
);
app.use(express.json());

// ===========================================================================
// DOCUMENTACIÓN SWAGGER (API DOCS)
// Servida mediante CDN y objeto OpenAPI importado para evitar lecturas de archivo
// ===========================================================================
const swaggerHtml = `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>DigitalMarket Users Service - API Docs</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
  <style>
    html { box-sizing: border-box; overflow-y: scroll; }
    *, *:before, *:after { box-sizing: inherit; }
    body { margin: 0; background: #fafafa; }
  </style>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-standalone-preset.js"></script>
  <script>
    window.onload = () => {
      window.ui = SwaggerUIBundle({
        url: '/swagger.json',
        dom_id: '#swagger-ui',
        presets: [
          SwaggerUIBundle.presets.apis,
          SwaggerUIStandalonePreset
        ],
        layout: "BaseLayout"
      });
    };
  </script>
</body>
</html>
`;

app.get("/swagger.json", (_req, res) => {
  res.json(openapi);
});

app.get("/docs", (_req, res) => {
  res.send(swaggerHtml);
});

// ===========================================================================
// RUTAS
// ===========================================================================
app.use("/auth", authRoutes);
app.use("/profiles", profileRoutes);

// Health check
app.get("/health", (_req, res) => {
  res.json({
    service: "users-service",
    status: "healthy",
    version: "1.0.0",
    environment: process.env.NODE_ENV || "development",
    timestamp: new Date().toISOString(),
  });
});

// ===========================================================================
// ARRANQUE — Local: app.listen() / Vercel: export default app
// ===========================================================================
const PORT = process.env.PORT || 5000;

// En Vercel (serverless) no se llama app.listen() — se exporta el app
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`[users-service] ✅ Running on port ${PORT}`);
    console.log(
      `[users-service] Environment: ${process.env.NODE_ENV || "development"}`,
    );
    console.log(
      `[users-service] Allowed CORS origins: ${allowedOrigins.join(", ") || "(none — CORS disabled)"}`,
    );
  });
}

export default app;
