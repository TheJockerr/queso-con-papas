export const openapi = {
  "openapi": "3.0.0",
  "info": {
    "title": "DigitalMarket — BFF API Gateway",
    "description": `## Backend For Frontend (BFF) — Gateway Central de DigitalMarket

El BFF es el **punto de entrada único** del frontend. Agrega, transforma y valida datos provenientes de múltiples servicios internos.

### Arquitectura
\`\`\`
Frontend (Next.js)
    │
    ▼
BFF :4000  ◄── Este servicio
    ├── /api/stores   → Supabase (datos de almacenes y productos)
    ├── /api/users    → users-service :5000 (auth y perfiles)
    └── /health       → Estado del sistema completo
\`\`\`

### Autenticación
Los endpoints marcados con 🔒 requieren un **JWT Bearer token** obtenido desde \`POST /api/users/login\`.

---
**Desarrollado por [Makinova Devs](https://makinova.dev)** 🚀`,
    "version": "1.0.0",
    "contact": {
      "name": "Makinova Devs",
      "url": "https://makinova.dev"
    },
    "license": {
      "name": "Privado — DigitalMarket SaaS"
    }
  },
  "servers": [
    {
      "url": process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : `http://localhost:${process.env.PORT || 4000}`,
      "description": process.env.VERCEL_URL ? "🌐 Producción (Vercel)" : "💻 Desarrollo Local"
    },
    {
      "url": "http://localhost:4000",
      "description": "💻 Desarrollo Local (fallback)"
    }
  ],
  "tags": [
    {
      "name": "Sistema",
      "description": "Estado y salud del BFF y sus dependencias"
    },
    {
      "name": "Almacenes",
      "description": "Catálogo de almacenes y productos (fuente: Supabase)"
    },
    {
      "name": "Usuarios",
      "description": "Autenticación y perfiles (proxy → users-service)"
    }
  ],
  "paths": {
    "/health": {
      "get": {
        "tags": ["Sistema"],
        "summary": "Estado del sistema completo",
        "description": "Verifica el estado del BFF y de todos los servicios asociados: users-service, Supabase y web frontend.",
        "operationId": "systemHealth",
        "responses": {
          "200": {
            "description": "✅ Estado del sistema retornado",
            "content": {
              "application/json": {
                "schema": { "$ref": "#/components/schemas/HealthResponse" },
                "example": {
                  "bff": {
                    "status": "healthy",
                    "port": 4000,
                    "timestamp": "2026-07-05T02:00:00.000Z"
                  },
                  "services": {
                    "usersService": { "status": "healthy", "url": "http://localhost:5000" },
                    "supabase": { "status": "healthy" },
                    "web": { "status": "healthy", "url": "http://localhost:3000" }
                  },
                  "architecture": "monorepo-hybrid",
                  "environment": "development"
                }
              }
            }
          }
        }
      }
    },
    "/api/stores": {
      "get": {
        "tags": ["Almacenes"],
        "summary": "Listar todos los almacenes",
        "description": "Retorna el catálogo completo de almacenes **aprobados** desde Supabase, incluyendo datos básicos de cada tienda.",
        "operationId": "getStores",
        "responses": {
          "200": {
            "description": "✅ Lista de almacenes",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": { "type": "boolean", "example": true },
                    "source": { "type": "string", "example": "supabase" },
                    "count": { "type": "integer", "example": 3 },
                    "stores": {
                      "type": "array",
                      "items": { "$ref": "#/components/schemas/Store" }
                    }
                  }
                }
              }
            }
          },
          "500": {
            "description": "❌ Error al consultar Supabase"
          }
        }
      }
    },
    "/api/stores/{id}": {
      "get": {
        "tags": ["Almacenes"],
        "summary": "Obtener un almacén por ID",
        "description": "Retorna los datos completos de un almacén específico, incluyendo su catálogo de productos.",
        "operationId": "getStoreById",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "description": "ID numérico del almacén",
            "schema": { "type": "integer", "example": 1 }
          }
        ],
        "responses": {
          "200": {
            "description": "✅ Almacén encontrado",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": { "type": "boolean", "example": true },
                    "source": { "type": "string", "example": "supabase" },
                    "store": { "$ref": "#/components/schemas/StoreDetail" }
                  }
                }
              }
            }
          },
          "400": { "description": "❌ ID de almacén inválido (no es un número)" },
          "404": { "description": "❌ Almacén no encontrado" }
        }
      }
    },
    "/api/stores/{id}/summary": {
      "get": {
        "tags": ["Almacenes"],
        "summary": "Resumen estadístico de un almacén",
        "description": "Retorna datos del almacén junto con estadísticas en tiempo real: productos activos, órdenes del día y ventas totales.",
        "operationId": "getStoreSummary",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "description": "ID numérico del almacén",
            "schema": { "type": "integer", "example": 1 }
          }
        ],
        "responses": {
          "200": {
            "description": "✅ Resumen generado",
            "content": {
              "application/json": {
                "example": {
                  "success": true,
                  "source": "bff-aggregated",
                  "summary": {
                    "store": { "id": 1, "name": "Almacén Don Tito", "city": "Santiago" },
                    "stats": {
                      "totalProducts": 24,
                      "activeOrders": 3,
                      "todaySales": 87500
                    }
                  }
                }
              }
            }
          },
          "400": { "description": "❌ ID inválido" },
          "404": { "description": "❌ Almacén no encontrado" }
        }
      }
    },
    "/api/users/login": {
      "post": {
        "tags": ["Usuarios"],
        "summary": "🔑 Iniciar sesión (proxy)",
        "description": "Delega la autenticación al `users-service`. Retorna el JWT y el perfil del usuario. Úsalo como primer paso para obtener el token para el resto de endpoints protegidos.",
        "operationId": "proxyLogin",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": { "$ref": "#/components/schemas/LoginRequest" },
              "examples": {
                "superAdmin": {
                  "summary": "Super Admin",
                  "value": { "email": "admin@test.com", "password": "123456" }
                },
                "storeOwner": {
                  "summary": "Dueño de Almacén",
                  "value": { "email": "owner@test.com", "password": "123456" }
                },
                "client": {
                  "summary": "Cliente",
                  "value": { "email": "client@test.com", "password": "123456" }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "✅ Inicio de sesión exitoso",
            "content": {
              "application/json": {
                "example": {
                  "success": true,
                  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
                  "profile": {
                    "id": "uuid",
                    "email": "admin@test.com",
                    "role": "super_admin",
                    "full_name": "Gonzalo Valenzuela",
                    "store_id": null
                  }
                }
              }
            }
          },
          "400": { "description": "❌ Faltan credenciales" },
          "401": { "description": "❌ Email o contraseña incorrectos" },
          "503": { "description": "❌ users-service no disponible" }
        }
      }
    },
    "/api/users/verify": {
      "post": {
        "tags": ["Usuarios"],
        "summary": "🔒 Verificar token JWT (proxy)",
        "description": "Valida el token Bearer contra el `users-service`. Retorna el payload decodificado si el token es válido.",
        "operationId": "proxyVerify",
        "security": [{ "BearerAuth": [] }],
        "responses": {
          "200": {
            "description": "✅ Verificación completada",
            "content": {
              "application/json": {
                "example": {
                  "valid": true,
                  "payload": { "sub": "uuid", "email": "admin@test.com", "role": "super_admin" }
                }
              }
            }
          },
          "401": { "description": "❌ Token inválido o ausente" },
          "503": { "description": "❌ users-service no disponible" }
        }
      }
    },
    "/api/users/roles": {
      "get": {
        "tags": ["Usuarios"],
        "summary": "Roles del sistema",
        "description": "Retorna la lista de roles disponibles con su ID y descripción.",
        "operationId": "getRoles",
        "responses": {
          "200": {
            "description": "✅ Lista de roles",
            "content": {
              "application/json": {
                "example": {
                  "success": true,
                  "roles": [
                    { "id": "client", "label": "Cliente Vecino", "description": "Explora almacenes y compra productos" },
                    { "id": "seller", "label": "Vendedor", "description": "Gestiona inventario del almacén asignado" },
                    { "id": "store_owner", "label": "Dueño de Almacén", "description": "Administra su almacén" },
                    { "id": "super_admin", "label": "Super Admin", "description": "Acceso total" }
                  ]
                }
              }
            }
          }
        }
      }
    }
  },
  "components": {
    "securitySchemes": {
      "BearerAuth": {
        "type": "http",
        "scheme": "bearer",
        "bearerFormat": "JWT",
        "description": "JWT obtenido desde `POST /api/users/login`. Incluir como: `Authorization: Bearer <token>`"
      }
    },
    "schemas": {
      "Store": {
        "type": "object",
        "description": "Datos básicos de un almacén",
        "properties": {
          "id": { "type": "integer", "example": 1 },
          "name": { "type": "string", "example": "Almacén Don Tito" },
          "description": { "type": "string", "example": "El almacén de toda la vida del barrio" },
          "address": { "type": "string", "example": "Av. Las Condes 8900, Santiago" },
          "image": { "type": "string", "format": "uri", "example": "https://images.unsplash.com/..." },
          "city": { "type": "string", "example": "Santiago" },
          "phone": { "type": "string", "example": "+56 9 1234 5678" },
          "owner_id": { "type": "string", "format": "uuid" },
          "status": { "type": "string", "enum": ["pending", "approved", "rejected"], "example": "approved" },
          "created_at": { "type": "string", "format": "date-time" }
        }
      },
      "StoreDetail": {
        "allOf": [
          { "$ref": "#/components/schemas/Store" },
          {
            "type": "object",
            "properties": {
              "products": {
                "type": "array",
                "description": "Catálogo de productos del almacén",
                "items": {
                  "type": "object",
                  "properties": {
                    "id": { "type": "integer", "example": 101 },
                    "title": { "type": "string", "example": "Arroz grado 1 (1kg)" },
                    "price": { "type": "number", "example": 1290 },
                    "stock": { "type": "integer", "example": 50 },
                    "image": { "type": "string", "format": "uri" },
                    "category": { "type": "string", "example": "Abarrotes" }
                  }
                }
              }
            }
          }
        ]
      },
      "LoginRequest": {
        "type": "object",
        "required": ["email", "password"],
        "properties": {
          "email": { "type": "string", "format": "email", "example": "admin@test.com" },
          "password": { "type": "string", "minLength": 6, "example": "123456" }
        }
      },
      "HealthResponse": {
        "type": "object",
        "properties": {
          "bff": {
            "type": "object",
            "properties": {
              "status": { "type": "string", "enum": ["healthy", "degraded"] },
              "port": { "type": "integer" },
              "timestamp": { "type": "string", "format": "date-time" }
            }
          },
          "services": { "type": "object" },
          "architecture": { "type": "string" },
          "environment": { "type": "string" }
        }
      }
    }
  }
};
