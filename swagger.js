// TODO [Punto 15] Documentación de la API con Swagger UI en /api/docs (usa index.js, rutas/*, swagger-ui-express).
// Documento OpenAPI 3 de TiendaPO. Se sirve en /api/docs con Swagger UI.

const esquema = {
  openapi: '3.0.3',
  info: {
    title: 'TiendaPO API',
    version: '1.0.0',
    description:
      'API REST de una tienda de plotter y fotocopias: productos, inventario, ' +
      'facturas, autenticación con JWT y estadísticas. Los GET son públicos; ' +
      'las escrituras requieren `Authorization: Bearer <token>`.',
  },
  servers: [{ url: '/', description: 'Servidor local' }],
  tags: [
    { name: 'Salud', description: 'Estado del servicio' },
    { name: 'Autenticación', description: 'Login, captcha y recuperación' },
    { name: 'Productos', description: 'CRUD de productos' },
    { name: 'Inventario', description: 'Movimientos y kardex' },
    { name: 'Facturas', description: 'Emisión, consulta y anulación' },
    { name: 'Estadísticas', description: 'Datos para el gráfico' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: { error: { type: 'string', example: 'Credenciales inválidas' } },
      },
      Errores: {
        type: 'object',
        properties: {
          errores: {
            type: 'array',
            items: { type: 'string' },
            example: ['email es obligatorio'],
          },
        },
      },
      Producto: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          nombre: { type: 'string', example: 'Fotocopia B/N A4' },
          descripcion: { type: 'string', nullable: true },
          categoria: { type: 'string', example: 'fotocopia' },
          unidad: { type: 'string', example: 'hoja' },
          precio: { type: 'string', example: '150.00' },
          stock: { type: 'integer', example: 0 },
          stock_minimo: { type: 'integer', example: 0 },
          controla_stock: { type: 'integer', enum: [0, 1], example: 0 },
          activo: { type: 'integer', enum: [0, 1], example: 1 },
          creado_en: { type: 'string', format: 'date-time' },
          actualizado_en: { type: 'string', format: 'date-time' },
        },
      },
      ProductoEntrada: {
        type: 'object',
        required: ['nombre', 'precio'],
        properties: {
          nombre: { type: 'string', maxLength: 120, example: 'Ploteo A0 color' },
          descripcion: { type: 'string', nullable: true },
          categoria: { type: 'string', example: 'plotter' },
          unidad: { type: 'string', example: 'm2' },
          precio: { type: 'number', example: 25000 },
          stock_minimo: { type: 'integer', example: 0 },
          controla_stock: { type: 'integer', enum: [0, 1], example: 0 },
        },
      },
      Movimiento: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          producto_id: { type: 'integer', example: 1 },
          tipo: { type: 'string', enum: ['entrada', 'salida', 'ajuste'] },
          cantidad: { type: 'integer', example: 20 },
          stock_anterior: { type: 'integer', example: 0 },
          stock_nuevo: { type: 'integer', example: 20 },
          motivo: { type: 'string', nullable: true },
          referencia: { type: 'string', nullable: true },
          creado_en: { type: 'string', format: 'date-time' },
        },
      },
      MovimientoEntrada: {
        type: 'object',
        required: ['tipo', 'cantidad'],
        properties: {
          tipo: { type: 'string', enum: ['entrada', 'salida', 'ajuste'] },
          cantidad: { type: 'integer', example: 20 },
          motivo: { type: 'string', example: 'compra inicial' },
          referencia: { type: 'string', example: 'pedido:12' },
        },
      },
      Factura: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          ci: { type: 'string', nullable: true, example: '4567890' },
          fecha: { type: 'string', format: 'date-time' },
          subtotal: { type: 'string', example: '91500.00' },
          descuento: { type: 'string', example: '500.00' },
          total: { type: 'string', example: '91000.00' },
          estado: { type: 'string', enum: ['emitida', 'anulada'] },
        },
      },
      FacturaEntrada: {
        type: 'object',
        required: ['items'],
        properties: {
          ci: { type: 'string', nullable: true, example: '4567890' },
          descuento: { type: 'number', example: 0 },
          items: {
            type: 'array',
            minItems: 1,
            items: {
              type: 'object',
              required: ['producto_id', 'cantidad'],
              properties: {
                producto_id: { type: 'integer', example: 1 },
                cantidad: { type: 'number', example: 10 },
              },
            },
          },
        },
      },
      Captcha: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          pregunta: { type: 'string', example: '¿Cuánto es 6 + 8?' },
          vigencia_segundos: { type: 'integer', example: 300 },
        },
      },
      Credenciales: {
        type: 'object',
        required: ['email', 'password', 'captcha_id', 'captcha_respuesta'],
        properties: {
          email: { type: 'string', example: 'duenio@tiendapo.com' },
          password: { type: 'string', example: 'TiendaPO2026!' },
          captcha_id: { type: 'string', format: 'uuid' },
          captcha_respuesta: { type: 'integer', example: 14 },
        },
      },
      RecuperacionOlvidar: {
        type: 'object',
        required: ['email', 'captcha_id', 'captcha_respuesta'],
        properties: {
          email: { type: 'string', example: 'duenio@tiendapo.com' },
          captcha_id: { type: 'string', format: 'uuid' },
          captcha_respuesta: { type: 'integer', example: 14 },
        },
      },
      RecuperacionRestablecer: {
        type: 'object',
        required: ['email', 'codigo', 'password'],
        properties: {
          email: { type: 'string', example: 'duenio@tiendapo.com' },
          codigo: { type: 'string', example: '482910' },
          password: { type: 'string', example: 'NuevaClave2026!' },
        },
      },
      LogAcceso: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          usuario_id: { type: 'integer', nullable: true },
          email: { type: 'string' },
          ip: { type: 'string', nullable: true },
          navegador: { type: 'string', nullable: true },
          evento: {
            type: 'string',
            enum: ['ingreso', 'salida', 'fallido', 'bloqueado', 'recuperacion'],
          },
          creado_en: { type: 'string', format: 'date-time' },
        },
      },
      Estadisticas: {
        type: 'object',
        properties: {
          desde: { type: 'string', example: '2026-12-01' },
          hasta: { type: 'string', example: '2026-12-31' },
          agrupacion: { type: 'string', enum: ['dia', 'mes'] },
          resumen: {
            type: 'object',
            properties: {
              facturas: { type: 'integer' },
              monto: { type: 'number' },
              ticket_promedio: { type: 'number' },
            },
          },
          porFecha: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                periodo: { type: 'string' },
                facturas: { type: 'integer' },
                monto: { type: 'number' },
              },
            },
          },
          porCategoria: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                categoria: { type: 'string' },
                cantidad: { type: 'number' },
                monto: { type: 'number' },
              },
            },
          },
        },
      },
    },
    responses: {
      NoAutorizado: {
        description: 'Falta el token o es inválido',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      Prohibido: {
        description: 'El rol no tiene permiso',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      NoEncontrado: {
        description: 'No existe el recurso',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      ErrorValidacion: {
        description: 'Datos inválidos',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['Salud'],
        summary: 'Estado de la API y de la base',
        responses: { 200: { description: 'Servicio y base OK' } },
      },
    },
    '/api/auth/captcha': {
      get: {
        tags: ['Autenticación'],
        summary: 'Genera un CAPTCHA de un solo uso',
        responses: {
          200: {
            description: 'CAPTCHA generado',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/Captcha' } },
            },
          },
        },
      },
    },
    '/api/auth/registro': {
      post: {
        tags: ['Autenticación'],
        summary: 'Crea el primer usuario (solo si la tabla está vacía)',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/Credenciales' } },
          },
        },
        responses: {
          201: { description: 'Usuario creado (rol admin) + token' },
          400: { $ref: '#/components/responses/ErrorValidacion' },
          409: { description: 'Ya existe un usuario' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Autenticación'],
        summary: 'Inicia sesión y devuelve el token',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/Credenciales' } },
          },
        },
        responses: {
          200: { description: 'Token JWT + usuario' },
          400: { $ref: '#/components/responses/ErrorValidacion' },
          401: {
            description: 'Credenciales inválidas (incluye intentos_restantes)',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          423: {
            description: 'Cuenta bloqueada por intentos fallidos (incluye minutos_restantes)',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/api/auth/logout': {
      post: {
        tags: ['Autenticación'],
        summary: 'Registra la salida en logs_acceso',
        security: [{ bearerAuth: [] }],
        responses: {
          204: { description: 'Salida registrada' },
          401: { $ref: '#/components/responses/NoAutorizado' },
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Autenticación'],
        summary: 'Devuelve el usuario del token',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Usuario' },
          401: { $ref: '#/components/responses/NoAutorizado' },
        },
      },
    },
    '/api/auth/email': {
      put: {
        tags: ['Autenticación'],
        summary: 'Cambia el correo del usuario autenticado',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password_actual'],
                properties: {
                  email: { type: 'string', example: 'nuevo@tiendapo.com' },
                  password_actual: { type: 'string', example: 'TiendaPO2026!' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Correo actualizado y nuevo token JWT' },
          400: { $ref: '#/components/responses/ErrorValidacion' },
          401: { $ref: '#/components/responses/NoAutorizado' },
          409: { description: 'Ya existe un usuario con ese correo' },
        },
      },
    },
    '/api/auth/password': {
      put: {
        tags: ['Autenticación'],
        summary: 'Cambia la contraseña del usuario autenticado',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['password_actual', 'password_nueva'],
                properties: {
                  password_actual: { type: 'string', example: 'TiendaPO2026!' },
                  password_nueva: { type: 'string', example: 'NuevaClave2026!' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Contraseña actualizada' },
          400: { $ref: '#/components/responses/ErrorValidacion' },
          401: { $ref: '#/components/responses/NoAutorizado' },
        },
      },
    },
    '/api/auth/logs': {
      get: {
        tags: ['Autenticación'],
        summary: 'Lista los accesos (solo admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'evento',
            in: 'query',
            schema: {
              type: 'string',
              enum: ['ingreso', 'salida', 'fallido', 'bloqueado', 'recuperacion'],
            },
          },
          { name: 'limit', in: 'query', schema: { type: 'integer', maximum: 200, default: 50 } },
          { name: 'offset', in: 'query', schema: { type: 'integer', default: 0 } },
        ],
        responses: {
          200: {
            description: 'Total y lista de logs',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    total: { type: 'integer' },
                    logs: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/LogAcceso' },
                    },
                  },
                },
              },
            },
          },
          401: { $ref: '#/components/responses/NoAutorizado' },
          403: { $ref: '#/components/responses/Prohibido' },
        },
      },
    },
    '/api/auth/olvidar': {
      post: {
        tags: ['Autenticación'],
        summary: 'Envía un código de verificación de 6 dígitos por correo',
        description:
          'Envía un código de verificación al email si la cuenta está activa. ' +
          'Si SMTP no está configurado y RECUPERACION_MOSTRAR_TOKEN=true, devuelve el código en la respuesta.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/RecuperacionOlvidar' },
            },
          },
        },
        responses: {
          200: { description: 'Código enviado (si la cuenta existe)' },
          400: { $ref: '#/components/responses/ErrorValidacion' },
        },
      },
    },
    '/api/auth/restablecer': {
      post: {
        tags: ['Autenticación'],
        summary: 'Cambia la contraseña con el código de verificación',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/RecuperacionRestablecer' },
            },
          },
        },
        responses: {
          200: { description: 'Contraseña actualizada' },
          400: {
            description: 'Código inválido/vencido o contraseña débil',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
    '/api/productos': {
      get: {
        tags: ['Productos'],
        summary: 'Lista productos (activos por defecto)',
        parameters: [
          { name: 'buscar', in: 'query', schema: { type: 'string' } },
          { name: 'categoria', in: 'query', schema: { type: 'string' } },
          {
            name: 'activo',
            in: 'query',
            description: '0 = inactivos, todos = todos',
            schema: { type: 'string' },
          },
          { name: 'limit', in: 'query', schema: { type: 'integer' } },
          { name: 'offset', in: 'query', schema: { type: 'integer' } },
        ],
        responses: { 200: { description: 'Lista de productos' } },
      },
      post: {
        tags: ['Productos'],
        summary: 'Crea un producto (el stock arranca en 0)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/ProductoEntrada' } },
          },
        },
        responses: {
          201: { description: 'Producto creado' },
          400: { $ref: '#/components/responses/ErrorValidacion' },
          401: { $ref: '#/components/responses/NoAutorizado' },
          403: { $ref: '#/components/responses/Prohibido' },
        },
      },
    },
    '/api/productos/{id}': {
      get: {
        tags: ['Productos'],
        summary: 'Obtiene un producto',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'Producto', content: { 'application/json': { schema: { $ref: '#/components/schemas/Producto' } } } },
          404: { $ref: '#/components/responses/NoEncontrado' },
        },
      },
      put: {
        tags: ['Productos'],
        summary: 'Actualiza los campos enviados',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/ProductoEntrada' } },
          },
        },
        responses: {
          200: { description: 'Producto actualizado' },
          400: { $ref: '#/components/responses/ErrorValidacion' },
          401: { $ref: '#/components/responses/NoAutorizado' },
          403: { $ref: '#/components/responses/Prohibido' },
          404: { $ref: '#/components/responses/NoEncontrado' },
        },
      },
      delete: {
        tags: ['Productos'],
        summary: 'Baja lógica (activo = 0)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          204: { description: 'Producto desactivado' },
          401: { $ref: '#/components/responses/NoAutorizado' },
          403: { $ref: '#/components/responses/Prohibido' },
          404: { $ref: '#/components/responses/NoEncontrado' },
        },
      },
    },
    '/api/productos/{id}/inventario': {
      get: {
        tags: ['Inventario'],
        summary: 'Kardex del producto',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Movimientos del producto' } },
      },
      post: {
        tags: ['Inventario'],
        summary: 'Registra entrada, salida o ajuste',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/MovimientoEntrada' } },
          },
        },
        responses: {
          201: { description: 'Movimiento registrado' },
          400: { $ref: '#/components/responses/ErrorValidacion' },
          401: { $ref: '#/components/responses/NoAutorizado' },
          403: { $ref: '#/components/responses/Prohibido' },
          404: { $ref: '#/components/responses/NoEncontrado' },
        },
      },
    },
    '/api/inventario/alertas': {
      get: {
        tags: ['Inventario'],
        summary: 'Productos con stock <= stock_minimo',
        responses: { 200: { description: 'Lista de alertas' } },
      },
    },
    '/api/facturas': {
      get: {
        tags: ['Facturas'],
        summary: 'Lista facturas',
        parameters: [
          { name: 'ci', in: 'query', schema: { type: 'string' } },
          { name: 'estado', in: 'query', schema: { type: 'string', enum: ['emitida', 'anulada'] } },
          { name: 'limit', in: 'query', schema: { type: 'integer' } },
          { name: 'offset', in: 'query', schema: { type: 'integer' } },
        ],
        responses: { 200: { description: 'Lista de facturas' } },
      },
      post: {
        tags: ['Facturas'],
        summary: 'Emite una factura y descuenta stock',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/FacturaEntrada' } },
          },
        },
        responses: {
          201: { description: 'Factura creada con su detalle' },
          400: {
            description: 'Datos inválidos o stock insuficiente',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          401: { $ref: '#/components/responses/NoAutorizado' },
          403: { $ref: '#/components/responses/Prohibido' },
        },
      },
    },
    '/api/facturas/{id}': {
      get: {
        tags: ['Facturas'],
        summary: 'Factura con su detalle',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'Factura' },
          404: { $ref: '#/components/responses/NoEncontrado' },
        },
      },
    },
    '/api/facturas/{id}/pdf': {
      get: {
        tags: ['Facturas'],
        summary: 'PDF de la factura',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: {
            description: 'Archivo PDF',
            content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } },
          },
          404: { $ref: '#/components/responses/NoEncontrado' },
        },
      },
    },
    '/api/facturas/{id}/anular': {
      put: {
        tags: ['Facturas'],
        summary: 'Anula la factura y devuelve el stock',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'Factura anulada' },
          401: { $ref: '#/components/responses/NoAutorizado' },
          403: { $ref: '#/components/responses/Prohibido' },
          404: { $ref: '#/components/responses/NoEncontrado' },
          409: { description: 'La factura ya está anulada' },
        },
      },
    },
    '/api/estadisticas/ventas': {
      get: {
        tags: ['Estadísticas'],
        summary: 'Ventas agrupadas por día o mes (solo admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'desde', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'hasta', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'agrupacion', in: 'query', schema: { type: 'string', enum: ['dia', 'mes'] } },
        ],
        responses: {
          200: {
            description: 'Resumen, por fecha y por categoría',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/Estadisticas' } },
            },
          },
          400: { $ref: '#/components/responses/ErrorValidacion' },
          401: { $ref: '#/components/responses/NoAutorizado' },
          403: { $ref: '#/components/responses/Prohibido' },
        },
      },
    },
  },
};

module.exports = esquema;
