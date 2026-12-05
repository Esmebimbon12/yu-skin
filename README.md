# YU Skin — Tienda Virtual de Cuidado Facial

**Eslogan:** *"Tu piel, tu esencia"*

Plataforma web de comercio electrónico multimarca enfocada en productos para el cuidado facial, desarrollada conforme a la identidad visual, planeación del negocio, investigación de mercado y guion técnico de **YU Skin**.

## Tecnologías reales implementadas
- **Frontend:** HTML5, CSS3 (variables de paleta corporativa y diseño responsivo) y JavaScript moderno (ES Modules) con tipografías oficiales de Google Fonts (`Cormorant Garamond` y `Montserrat`).
- **Backend:** Servidor HTTP y API REST en **Node.js** (`node:http`, `node:crypto`).
- **Base de datos:** **SQLite** mediante el módulo nativo `node:sqlite` (`DatabaseSync`), almacenada en `data/yuskin.db`.
- **Autenticación y seguridad:** Contraseñas cifradas con `scrypt` + sal aleatoria (`crypto.scryptSync`), sesiones firmadas con `HMAC-SHA256` en cookies `HttpOnly`, y validación de permisos (`cliente` / `admin`) en el servidor.
- **Módulo de pagos:** **Preparado para integración** (registra pedidos, valida existencias y calcula importes sin simular ni ejecutar cobros reales).

## Cómo ejecutar el proyecto
```bash
npm start
```
El sitio queda disponible en: `http://localhost:3000`

Para ejecutar las pruebas automatizadas:
```bash
npm test
```

## Cuentas de demostración (Guion Técnico)
- **Cliente de prueba:** `andrea.demo@yuskin.mx` / `Cliente2026!`
- **Administrador de prueba:** `admin@yuskin.mx` / `AdminYuSkin2026!`

## Módulos incluidos
1. **Tienda pública:** Inicio (propuesta visual corporativa), Catálogo de 20 productos con búsqueda y filtros por categoría/marca/paso de rutina, Ficha detallada de producto con reseñas y favoritos, Carrito lateral, Proceso de compra, Categorías, Promociones (`YUSKIN10`, `ESENCIA15`), Nosotros y Contacto.
2. **Cuenta de cliente:** Registro validado, inicio/cierre de sesión, favoritos e historial de pedidos.
3. **Panel administrativo (acceso restringido):** Resumen con KPIs, gestión de productos (crear/editar/activar), categorías, control de inventario con historial de movimientos, gestión de estados de pedidos, usuarios/permisos, promociones y mensajes de contacto.
