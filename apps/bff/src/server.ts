import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import usersRoutes from "./routes/users.routes";
import storesRoutes from "./routes/stores.routes";
import healthRoutes from "./routes/health.routes";
import { openapi } from "./docs/openapi";

// Cargar .env y después .env.local (tiene precedencia, como en Next.js)
dotenv.config();
dotenv.config({ path: ".env.local", override: true });

// ===========================================================================
// STARTUP VALIDATION — Verificar variables de entorno requeridas
// ===========================================================================
function validateEnvironment(): void {
  const required: string[] = ["SUPABASE_URL", "SUPABASE_ANON_KEY"];

  if (process.env.NODE_ENV === "production") {
    required.push("FRONTEND_URL", "USERS_SERVICE_URL");
  }

  const missing = required.filter((key) => {
    const val = process.env[key] || process.env[`NEXT_PUBLIC_${key}`];
    return !val?.trim();
  });

  if (missing.length > 0) {
    console.error(
      `[BFF] ❌ Missing required environment variables:\n` +
        missing.map((k) => `   - ${k} (or NEXT_PUBLIC_${k})`).join("\n") +
        `\n\nAdd them to .env.local (development) or Vercel dashboard (production).\n` +
        `Server startup aborted.`,
    );
    process.exit(1);
  }
}

validateEnvironment();

// ===========================================================================
// CORS — Orígenes permitidos
// En producción, se requiere FRONTEND_URL configurado explícitamente.
// En desarrollo se permiten los puertos locales.
// ===========================================================================
const allowedOrigins: string[] = [
  ...(process.env.NODE_ENV !== "production"
    ? ["http://localhost:3000"]
    : []),
  ...[process.env.FRONTEND_URL].filter((o): o is string => Boolean(o)),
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
  <title>DigitalMarket BFF - API Docs</title>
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
// RUTAS DEL BFF
// El BFF actúa como punto de entrada único para el frontend.
// Agrega, valida y transforma datos provenientes de múltiples servicios.
// ===========================================================================

// /health — Estado general del sistema
app.use("/health", healthRoutes);

// /api/users — Operaciones de autenticación y perfiles (delega a users-service)
app.use("/api/users", usersRoutes);

// /api/stores — Datos del catálogo de almacenes (delega a Supabase)
app.use("/api/stores", storesRoutes);

// Catch-all: ruta no encontrada
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Ruta no encontrada en el BFF de DIGITALMARKET",
  });
});

// ===========================================================================
// ARRANQUE — Local: app.listen() / Vercel: export default app
// ===========================================================================
const PORT = process.env.PORT || 4000;

// En Vercel (serverless) no se llama app.listen() — se exporta el app
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`[BFF] ✅ Running on port ${PORT}`);
    console.log(`[BFF] Environment: ${process.env.NODE_ENV || "development"}`);
    console.log(
      `[BFF] Allowed CORS origins: ${allowedOrigins.join(", ") || "(none — CORS disabled)"}`,
    );
    console.log(
      `[BFF] Proxying users-service at ${process.env.USERS_SERVICE_URL || "http://localhost:5000"}`,
    );
  });
}

export default app;