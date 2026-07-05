export const openapi = {
  "openapi": "3.0.0",
  "info": {
    "title": "DigitalMarket — Users Service API",
    "description": `## Microservicio de Usuarios y Autenticación

Gestiona el registro, autenticación JWT y perfiles de usuario de la plataforma **DigitalMarket**.

### Flujo de Autenticación
1. \`POST /auth/login\` → Recibe credenciales → Retorna **JWT Bearer token**
2. El token se incluye en cada petición protegida: \`Authorization: Bearer <token>\`
3. \`POST /auth/verify\` → Valida el token y retorna el payload decodificado

### Roles del Sistema
| Rol | Acceso |
|-----|--------|
| \`client\` | Explorar almacenes, carrito, órdenes |
| \`seller\` | Gestionar inventario de su almacén |
| \`store_owner\` | Panel de dueño, invitar vendedores |
| \`super_admin\` | Acceso total a la plataforma |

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
        : `http://localhost:${process.env.PORT || 5000}`,
      "description": process.env.VERCEL_URL ? "🌐 Producción (Vercel)" : "💻 Desarrollo Local"
    },
    {
      "url": "http://localhost:5000",
      "description": "💻 Desarrollo Local (fallback)"
    }
  ],
  "tags": [
    {
      "name": "Sistema",
      "description": "Estado y salud del servicio"
    },
    {
      "name": "Autenticación",
      "description": "Login y verificación de tokens JWT"
    },
    {
      "name": "Perfiles",
      "description": "Datos de perfil de usuario y roles del sistema"
    }
  ],
  "paths": {
    "/health": {
      "get": {
        "tags": ["Sistema"],
        "summary": "Health Check",
        "description": "Verifica que el servicio esté activo y retorna su versión, entorno y timestamp actual.",
        "operationId": "healthCheck",
        "responses": {
          "200": {
            "description": "Servicio operativo",
            "content": {
              "application/json": {
                "schema": { "$ref": "#/components/schemas/HealthResponse" },
                "example": {
                  "service": "users-service",
                  "status": "healthy",
                  "version": "1.0.0",
                  "environment": "development",
                  "timestamp": "2026-07-05T02:00:00.000Z"
                }
              }
            }
          }
        }
      }
    },
    "/auth/login": {
      "post": {
        "tags": ["Autenticación"],
        "summary": "Iniciar sesión",
        "description": "Autentica al usuario con email y contraseña. Retorna un **JWT Bearer token** firmado con una duración de 8 horas.",
        "operationId": "login",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": { "$ref": "#/components/schemas/LoginRequest" },
              "examples": {
                "admin": {
                  "summary": "Admin / Super Admin",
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
            "description": "✅ Autenticación exitosa",
            "content": {
              "application/json": {
                "schema": { "$ref": "#/components/schemas/LoginResponse" },
                "example": {
                  "success": true,
                  "source": "supabase",
                  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
                  "profile": {
                    "id": "uuid-here",
                    "email": "admin@test.com",
                    "role": "super_admin",
                    "full_name": "Gonzalo Valenzuela",
                    "store_id": null
                  }
                }
              }
            }
          },
          "400": {
            "description": "❌ Faltan parámetros requeridos (email o password)",
            "content": {
              "application/json": {
                "example": { "success": false, "message": "Email y password son requeridos" }
              }
            }
          },
          "401": {
            "description": "❌ Credenciales inválidas",
            "content": {
              "application/json": {
                "example": { "success": false, "message": "Credenciales inválidas" }
              }
            }
          }
        }
      }
    },
    "/auth/verify": {
      "post": {
        "tags": ["Autenticación"],
        "summary": "Verificar token JWT",
        "description": "Verifica si el token Bearer es válido y no ha expirado. Retorna el payload decodificado con la información del usuario.",
        "operationId": "verifyToken",
        "security": [{ "BearerAuth": [] }],
        "responses": {
          "200": {
            "description": "✅ Token válido",
            "content": {
              "application/json": {
                "schema": { "$ref": "#/components/schemas/VerifyResponse" },
                "example": {
                  "valid": true,
                  "payload": {
                    "sub": "user-uuid",
                    "email": "admin@test.com",
                    "role": "super_admin",
                    "full_name": "Gonzalo Valenzuela",
                    "store_id": null,
                    "iat": 1780351489,
                    "exp": 1780380289
                  }
                }
              }
            }
          },
          "401": {
            "description": "❌ Token inválido, expirado o ausente",
            "content": {
              "application/json": {
                "example": { "valid": false, "message": "Token inválido o expirado" }
              }
            }
          }
        }
      }
    },
    "/profiles/me": {
      "get": {
        "tags": ["Perfiles"],
        "summary": "Perfil del usuario autenticado",
        "description": "Retorna los datos de perfil del usuario dueño del token JWT provisto.",
        "operationId": "getMyProfile",
        "security": [{ "BearerAuth": [] }],
        "responses": {
          "200": {
            "description": "✅ Perfil retornado exitosamente",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": { "type": "boolean", "example": true },
                    "profile": { "$ref": "#/components/schemas/Profile" }
                  }
                }
              }
            }
          },
          "401": {
            "description": "❌ Token ausente o inválido"
          }
        }
      }
    },
    "/profiles/roles": {
      "get": {
        "tags": ["Perfiles"],
        "summary": "Roles disponibles del sistema",
        "description": "Retorna la lista completa de roles del sistema con su ID, etiqueta y descripción.",
        "operationId": "getRoles",
        "responses": {
          "200": {
            "description": "✅ Lista de roles",
            "content": {
              "application/json": {
                "example": {
                  "success": true,
                  "roles": [
                    { "id": "client", "label": "Cliente Vecino", "description": "Explora almacenes y realiza pedidos" },
                    { "id": "seller", "label": "Vendedor", "description": "Gestiona inventario del almacén asignado" },
                    { "id": "store_owner", "label": "Dueño de Almacén", "description": "Administra su almacén e invita vendedores" },
                    { "id": "super_admin", "label": "Super Administrador", "description": "Acceso total a la plataforma" }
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
        "description": "Token JWT obtenido desde `POST /auth/login`. Incluirlo como: `Authorization: Bearer <token>`"
      }
    },
    "schemas": {
      "Profile": {
        "type": "object",
        "description": "Perfil de usuario de DigitalMarket",
        "properties": {
          "id": { "type": "string", "format": "uuid", "example": "a1b2c3d4-..." },
          "email": { "type": "string", "format": "email", "example": "usuario@ejemplo.com" },
          "role": {
            "type": "string",
            "enum": ["client", "seller", "store_owner", "super_admin"],
            "example": "client"
          },
          "full_name": { "type": "string", "example": "Juan Pérez" },
          "store_id": { "type": "integer", "nullable": true, "example": 1 }
        }
      },
      "LoginRequest": {
        "type": "object",
        "required": ["email", "password"],
        "properties": {
          "email": { "type": "string", "format": "email", "example": "admin@test.com" },
          "password": { "type": "string", "minLength": 6, "example": "123456" }
        }
      },
      "LoginResponse": {
        "type": "object",
        "properties": {
          "success": { "type": "boolean", "example": true },
          "source": { "type": "string", "enum": ["supabase", "mock"], "example": "supabase" },
          "token": { "type": "string", "description": "JWT Bearer token (válido 8 horas)" },
          "profile": { "$ref": "#/components/schemas/Profile" }
        }
      },
      "VerifyResponse": {
        "type": "object",
        "properties": {
          "valid": { "type": "boolean", "example": true },
          "payload": {
            "type": "object",
            "properties": {
              "sub": { "type": "string", "example": "user-uuid" },
              "email": { "type": "string", "example": "admin@test.com" },
              "role": { "type": "string", "example": "super_admin" },
              "full_name": { "type": "string", "example": "Gonzalo Valenzuela" },
              "store_id": { "type": "integer", "nullable": true },
              "iat": { "type": "integer", "description": "Emitido en (Unix timestamp)" },
              "exp": { "type": "integer", "description": "Expira en (Unix timestamp)" }
            }
          }
        }
      },
      "HealthResponse": {
        "type": "object",
        "properties": {
          "service": { "type": "string", "example": "users-service" },
          "status": { "type": "string", "enum": ["healthy", "degraded"], "example": "healthy" },
          "version": { "type": "string", "example": "1.0.0" },
          "environment": { "type": "string", "example": "development" },
          "timestamp": { "type": "string", "format": "date-time" }
        }
      }
    }
  }
};
