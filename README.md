# TiendaPO — Backend

API REST para una tienda de plotter y fotocopias con **Node.js + Express 5 +
MySQL/MariaDB (mysql2)**, organizada por capas.

## Estructura

```
proyecto/
├── controladores/
│   ├── productoControlador.js
│   ├── inventarioControlador.js
│   ├── facturaControlador.js
│   ├── authControlador.js
│   ├── recuperacionControlador.js
│   └── estadisticaControlador.js
├── modelos/
│   ├── productoModelo.js
│   ├── inventarioModelo.js
│   ├── facturaModelo.js
│   ├── usuarioModelo.js
│   ├── logModelo.js
│   ├── recuperacionModelo.js
│   └── estadisticaModelo.js
├── rutas/
│   ├── productoRutas.js
│   ├── inventarioRutas.js
│   ├── facturaRutas.js
│   ├── authRutas.js
│   ├── recuperacionRutas.js
│   └── estadisticaRutas.js
├── middlewares/
│   └── auth.js
├── utilidades/
│   ├── captcha.js
│   ├── password.js
│   ├── auditoria.js
│   ├── token.js
│   └── pdf.js
├── config/
│   └── bd.js
├── db/
│   └── esquema.sql
├── index.js
├── swagger.js
└── package.json
```

## Puesta en marcha

```bash
npm install     # dependencias
npm run dev     # desarrollo (nodemon)
npm start       # producción
```

Servidor en <http://localhost:3000>. La conexión se configura en `.env`
(plantilla en `.env.example`).

### Frontend (React + Vite)

```
frontend/
├── src/            # componentes y páginas
├── index.html
├── vite.config.js  # proxy /api -> http://localhost:3000
└── package.json
```

```bash
cd frontend
npm install
npm run dev    # http://localhost:5173
npm run build  # genera frontend/dist
```

En desarrollo, todo `/api/...` se redirige al backend por el proxy de Vite, así
que no hay problemas de CORS. Hay que tener la API corriendo en el puerto 3000.

Para crear las tablas (borra y recrea, pierde datos):

```powershell
Get-Content db\esquema.sql -Raw | & "J:\Programs\xampp\mysql\bin\mysql.exe" -u root
```

## Endpoints

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/health` | Estado de la API y de la conexión |
| GET | `/api/productos` | Lista activos (`?buscar=`, `?categoria=`, `?activo=0`, `?activo=todos`, `?limit=`, `?offset=`) |
| GET | `/api/productos/:id` | Obtiene un producto |
| POST | `/api/productos` | Crea un producto (el stock arranca en 0) |
| PUT | `/api/productos/:id` | Actualiza los campos enviados |
| DELETE | `/api/productos/:id` | Baja lógica (`activo = 0`) |
| GET | `/api/productos/:id/inventario` | Historial de movimientos (kardex) |
| POST | `/api/productos/:id/inventario` | Registra entrada, salida o ajuste |
| GET | `/api/inventario/alertas` | Productos con `stock <= stock_minimo` |
| GET | `/api/facturas` | Lista facturas (`?ci=`, `?estado=`, `?limit=`, `?offset=`) |
| POST | `/api/facturas` | Emite factura con ítems y descuenta stock |
| GET | `/api/facturas/:id` | Factura con su detalle |
| GET | `/api/facturas/:id/pdf` | PDF de la factura |
| PUT | `/api/facturas/:id/anular` | Anula y devuelve el stock |
| GET | `/api/estadisticas/ventas` | Datos para el gráfico (`?desde=`, `?hasta=`, `?agrupacion=dia|mes`) |

### Inventario

`productos.stock` es el saldo actual y **no se puede editar** con `POST`/`PUT`.
Todo cambio se registra como movimiento (`entrada`, `salida`, `ajuste`) en
`movimientos_inventario`, dentro de una transacción con `SELECT ... FOR UPDATE`:

```json
{ "tipo": "entrada", "cantidad": 20, "motivo": "compra inicial" }
{ "tipo": "salida",  "cantidad": 5,  "motivo": "venta", "referencia": "pedido:12" }
{ "tipo": "ajuste",  "cantidad": -2, "motivo": "conteo físico" }
```

- `entrada` y `salida` reciben cantidades positivas.
- `ajuste` recibe el delta (puede ser negativo).
- `controla_stock = 0` para servicios (fotocopia, ploteo): no se descuenta.
- `cantidad` se guarda con signo; se cumple `stock = SUM(cantidad)`.

## Facturas

`POST /api/facturas` recibe CI (opcional), descuento e ítems; el servidor toma el
precio del producto, calcula los totales y descuenta stock en la misma
transacción (nunca confía en totales enviados por el cliente).

```json
{
  "ci": "4567890",
  "descuento": 0,
  "items": [
    { "producto_id": 1, "cantidad": 10 },
    { "producto_id": 2, "cantidad": 2 }
  ]
}
```

- `subtotal = Σ(cantidad × precio_unitario)`, `total = subtotal − descuento`.
- `factura_detalle` guarda una foto de nombre y precio del momento.
- Los productos con `controla_stock = 1` generan una `salida` de inventario.
- `PUT /api/facturas/:id/anular` marca `anulada` y genera las `entrada` de stock.
- Las facturas no se borran: se anulan.

## Estadísticas (datos para el gráfico)

`GET /api/estadisticas/ventas` (solo `admin`) devuelve los números; el gráfico
lo dibuja el frontend. Parámetros opcionales:

| Parámetro | Default | Valores |
| --- | --- | --- |
| `desde` | día 1 del mes de `hasta` | `YYYY-MM-DD` |
| `hasta` | hoy | `YYYY-MM-DD` |
| `agrupacion` | `dia` | `dia` o `mes` |

```json
{
  "desde": "2026-12-01",
  "hasta": "2026-12-31",
  "agrupacion": "dia",
  "resumen": { "facturas": 12, "monto": 250000, "ticket_promedio": 20833.33 },
  "porFecha": [{ "periodo": "2026-12-01", "facturas": 3, "monto": 45000 }],
  "porCategoria": [{ "categoria": "plotter", "cantidad": 10, "monto": 90000 }]
}
```

Solo se cuentan facturas `emitida` (las anuladas no suman). Si no se envía
`desde` ni `hasta`, toma el mes en curso.

## Autenticación

Login con JWT, CAPTCHA obligatorio y permisos por rol (`admin` / `vendedor`).
`POST /api/auth/registro` solo funciona mientras la tabla `usuarios` esté vacía
y crea el primer usuario como `admin`; después queda cerrado.

### Flujo

1. `GET /api/auth/captcha` → `{ id, pregunta, vigencia_segundos }` (un solo uso, 5 min).
2. Enviar el captcha junto con las credenciales:

```json
{
  "email": "duenio@tiendapo.com",
  "password": "TiendaPO2026!",
  "captcha_id": "uuid",
  "captcha_respuesta": 12
}
```

3. `POST /api/auth/registro` evalúa la fuerza de la contraseña: si es **débil**
   (menos de 3 de 6 criterios) responde `400` con `nivel` y `sugerencias`.
   La contraseña se guarda cifrada con bcrypt.
4. `POST /api/auth/login` devuelve `{ token, usuario }`.
5. El token se manda en las rutas protegidas: `Authorization: Bearer <token>`.

### Intentos fallidos y bloqueo

- Cada contraseña incorrecta suma `usuarios.intentos_fallidos` y la respuesta
  incluye `intentos_restantes`.
- Al llegar a `LOGIN_MAX_INTENTOS` (3 por defecto) la cuenta se bloquea
  `LOGIN_BLOQUEO_MINUTOS` (15 por defecto) y responde `423` con
  `minutos_restantes`.
- Mientras está bloqueada, cualquier login (incluso con la clave correcta)
  devuelve `423`.
- Un login exitoso resetea el contador y el bloqueo.
- Los valores se configuran en `.env`.

### Log de accesos

Cada evento se guarda en `logs_acceso` (usuario, email, IP, navegador, evento,
fecha). Eventos: `ingreso`, `salida`, `fallido`, `bloqueado`, `recuperacion`.

| Ruta | Método | Acceso |
| --- | --- | --- |
| `/api/auth/logout` | POST | Token — registra la salida (`204`) |
| `/api/auth/logs` | GET | Solo `admin` (`?evento=`, `?limit=`, `?offset=`) |
| `/api/auth/admin/ajustes` | GET | Solo `admin` — devuelve configuración pública (bloqueo de intentos, recuperación, expiración del token) |

Con JWT el `logout` **no invalida el token** (no hay sesión en el servidor):
solo deja el registro de salida. Para invalidarlo de verdad haría falta una
lista negra o sesiones con cookie.

### Recuperación de contraseña

Dos pasos, con tabla `recuperacion_password` (solo se guarda el **hash** del
token, vence a los `RECUPERACION_MINUTOS` = 30 y es de un solo uso).

1. `POST /api/auth/olvidar` con `{ email, captcha_id, captcha_respuesta }`.
   - Responde siempre el mismo mensaje, exista o no la cuenta.
   - Si la cuenta existe, genera el token y lo devuelve en `token` (modo TP,
     `RECUPERACION_MOSTRAR_TOKEN=true`). En producción se enviaría por email.
   - Al pedir uno nuevo, los tokens anteriores se invalidan.
2. `POST /api/auth/restablecer` con `{ token, password }`.
   - Valida el token (vigente y sin usar) y la fuerza de la contraseña.
   - Actualiza la clave con bcrypt, descuenta el token y desbloquea la cuenta.

```json
// POST /api/auth/olvidar  →  200
{ "mensaje": "Si el email corresponde a una cuenta activa...", "expira_minutos": 30, "token": "…" }

// POST /api/auth/restablecer  →  200
{ "mensaje": "Contraseña actualizada. Ya podés iniciar sesión." }
```

### Permisos

| Ruta | Acceso |
| --- | --- |
| GET públicos (productos, facturas, inventario) | Público |
| POST/PUT/DELETE productos e inventario | `admin` |
| POST facturas / anular factura | `admin` o `vendedor` |
| `/api/auth/me`, `/api/auth/logout` | Token |
| `/api/auth/olvidar`, `/api/auth/restablecer` | Público (CAPTCHA / token) |
| `/api/auth/logs`, `/api/estadisticas/ventas` | Solo `admin` |

El rol viaja dentro del JWT. `middlewares/auth.js` expone `auth` y
`autorizar(...roles)`.

### Eliminación lógica

`DELETE /api/productos/:id` no borra la fila: pone `activo = 0`. El listado
muestra solo activos por defecto (`?activo=0` inactivos, `?activo=todos` todos).

## Documentación (Swagger)

La API está documentada con OpenAPI 3 y Swagger UI:

- <http://localhost:3000/api/docs> — interfaz interactiva (probar endpoints).
- <http://localhost:3000/api/docs.json> — documento OpenAPI en JSON.

La definición vive en `swagger.js`; `index.js` la monta con
`swagger-ui-express`. Para las rutas protegidas, usá el botón **Authorize** y
pegá el token JWT.

## Capas

`index.js` monta las rutas → `rutas/*` decide qué controlador atiende →
`controladores/*` valida y responde → `modelos/*` ejecuta el SQL con
placeholders (`?`) → `config/bd.js`.

## Mapa de los 17 puntos de la rúbrica y archivos utilizados

| Punto | Requisito | Archivos donde se implementa |
| --- | --- | --- |
| **1** | Objetivo bien definido (Atelier Brynovan) | `index.js`, `README.md`, `frontend/src/paginas/Dashboard.jsx` |
| **2** | Menú de navegación | `frontend/src/componentes/layout/BarraLateral.jsx`, `frontend/src/componentes/layout/Layout.jsx`, `frontend/src/componentes/layout/Encabezado.jsx` |
| **3** | CRUD con eliminación lógica (`activo = 0`) | `rutas/productoRutas.js`, `controladores/productoControlador.js`, `modelos/productoModelo.js`, `frontend/src/paginas/Productos.jsx`, `frontend/src/servicios/productos.js` |
| **4** | Frontend en React | `frontend/package.json`, `frontend/src/App.jsx`, `frontend/src/main.jsx` |
| **5** | Backend en Node.js | `index.js`, `package.json`, `config/bd.js`, `db/esquema.sql` |
| **6** | Validaciones en campos de entrada | `controladores/productoControlador.js`, `controladores/facturaControlador.js`, `controladores/inventarioControlador.js`, `controladores/authControlador.js`, `controladores/recuperacionControlador.js`, `frontend/src/paginas/Productos.jsx`, `frontend/src/paginas/FacturaNueva.jsx`, `frontend/src/paginas/Login.jsx`, `frontend/src/paginas/Recuperar.jsx` |
| **7** | Reporte en PDF | `utilidades/pdf.js`, `controladores/facturaControlador.js`, `rutas/facturaRutas.js`, `frontend/src/paginas/FacturaDetalle.jsx` |
| **8** | Gráfico estadístico | `rutas/estadisticaRutas.js`, `controladores/estadisticaControlador.js`, `modelos/estadisticaModelo.js`, `frontend/src/componentes/graficos/GraficoVentas.jsx`, `frontend/src/componentes/graficos/GraficoCategorias.jsx`, `frontend/src/paginas/Dashboard.jsx` |
| **9** | Validación de fuerza de contraseña y guardado encriptado | `utilidades/password.js`, `controladores/authControlador.js`, `controladores/recuperacionControlador.js`, `modelos/usuarioModelo.js` |
| **10** | Autenticación (login y permisos) + CAPTCHA | `middlewares/auth.js`, `utilidades/captcha.js`, `rutas/authRutas.js`, `controladores/authControlador.js`, `frontend/src/contexto/SesionContexto.jsx`, `frontend/src/componentes/RutaProtegida.jsx`, `frontend/src/paginas/Login.jsx` |
| **11** | Bloqueo tras 3 intentos fallidos y desbloqueo temporal | `controladores/authControlador.js`, `modelos/usuarioModelo.js`, `.env` (`LOGIN_MAX_INTENTOS`, `LOGIN_BLOQUEO_MINUTOS`) |
| **12** | Recuperación de contraseña olvidada (código por correo) | `rutas/recuperacionRutas.js`, `controladores/recuperacionControlador.js`, `modelos/recuperacionModelo.js`, `utilidades/token.js`, `utilidades/correo.js`, `frontend/src/paginas/Recuperar.jsx` |
| **13** | Log de accesos (usuario, IP, evento, navegador, fecha/hora) | `utilidades/auditoria.js`, `modelos/logModelo.js`, `db/esquema.sql` (`logs_acceso`), `controladores/authControlador.js`, `controladores/recuperacionControlador.js`, `frontend/src/paginas/Ajustes.jsx` |
| **14** | Funcionamiento desde dispositivo móvil (responsivo) | `frontend/src/estilos/global.css`, `frontend/src/componentes/layout/Layout.jsx`, `frontend/index.html` |
| **15** | Documentación de API con Swagger | `swagger.js`, `index.js` (`/api/docs` y `/api/docs.json`) |
| **16** | Subida a GitHub | `.gitignore` y repositorio Git del proyecto |
| **17** | Despliegue en sitio gratuito (Render) | `package.json` (`build`, `start`), `index.js` (sirve `frontend/dist`), `.env.example`, `db/esquema-aiven.sql` |
