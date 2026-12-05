# 🚀 Guía de Despliegue - YU Skin a GitHub y Vercel

## 📋 Paso 1: Subir a GitHub

### Opción A: Usando Token Personal (Recomendado)

1. **Generar un Personal Access Token en GitHub:**
   - Ve a: https://github.com/settings/tokens
   - Click en **"Generate new token (classic)"**
   - Dale un nombre: `yu-skin-deploy`
   - Selecciona permisos:
     - ✅ repo (acceso completo a repositorios)
     - ✅ user (datos de perfil)
     - ✅ admin:repo_hook (webhooks)
   - Click en **"Generate token"**
   - **Copia el token y guárdalo en un lugar seguro**

2. **Hacer push del código:**
   ```powershell
   cd c:\Users\esmer\OneDrive\Escritorio\cladia
   git push -u origin main
   ```
   - Cuando pida **usuario**: ingresa tu usuario de GitHub
   - Cuando pida **contraseña**: pega el token generado

### Opción B: Usando HTTPS con Almacenamiento de Credenciales

```powershell
cd c:\Users\esmer\OneDrive\Escritorio\cladia
git config credential.helper store
git push -u origin main
```

Luego:
- Usuario: tu usuario de GitHub
- Contraseña: tu token

---

## 🌐 Paso 2: Verificar en GitHub

1. Ve a: https://github.com/esmeraldaresendiz05-maker/yu-skin
2. Verifica que el código esté ahí
3. Deberías ver los siguientes archivos:
   - ✅ server.js
   - ✅ package.json
   - ✅ vercel.json
   - ✅ public/ (carpeta con HTML, CSS, JS)
   - ✅ .gitignore

---

## 🔧 Paso 3: Desplegar en Vercel

### Opción A: Desde la Web (Más Fácil)

1. Ve a: https://vercel.com/signup
2. Crea una cuenta (o inicia sesión)
3. Click en **"Import Project"**
4. Selecciona **"GitHub"** como origen
5. Autoriza Vercel para acceder a GitHub
6. Selecciona el repositorio: **yu-skin**
7. Click en **"Import"**
8. Vercel detectará automáticamente:
   - **Framework Preset**: Node.js
   - **Root Directory**: ./
   - **Build Command**: npm run build (o déjalo vacío)
   - **Start Command**: node server.js
9. Click en **"Deploy"**
10. ¡Espera a que se complete el despliegue! ✅

### Opción B: Desde la Terminal (Avanzado)

1. Instala Vercel CLI:
   ```powershell
   npm install -g vercel
   ```

2. Inicia sesión en Vercel:
   ```powershell
   vercel login
   ```

3. Desde la carpeta del proyecto:
   ```powershell
   cd c:\Users\esmer\OneDrive\Escritorio\cladia
   vercel --prod
   ```

4. Sigue las instrucciones en la terminal

---

## ✅ Verificación Final

1. **URL de Vercel:**
   - Se generará algo como: `https://yu-skin-xxx.vercel.app`
   - Vercel te la mostrará cuando termine el despliegue

2. **Prueba las URLs:**
   - Inicio: `https://tu-url.vercel.app`
   - Productos: `https://tu-url.vercel.app/#/catalogo`
   - Contacto + Mapa: `https://tu-url.vercel.app/#/contacto`

3. **Si no funciona:**
   - Ve a tu proyecto en Vercel
   - Click en **"Deployments"**
   - Verifica los logs en **"Build Logs"** y **"Runtime Logs"**
   - Busca errores

---

## 🔄 Paso 4: Actualizaciones Futuras

Cada vez que hagas cambios:

```powershell
# 1. Agregar cambios
git add .

# 2. Crear commit
git commit -m "Descripción del cambio"

# 3. Subir a GitHub
git push origin main

# 4. Vercel detectará automáticamente y desplegará
```

Vercel desplegará automáticamente cada vez que hagas push a `main`.

---

## 📱 URLs Finales

Una vez desplegado en Vercel:

| Página | URL |
|--------|-----|
| **Inicio** | `https://tu-url.vercel.app/` |
| **Productos** | `https://tu-url.vercel.app/#/catalogo` |
| **Categorías** | `https://tu-url.vercel.app/#/categorias` |
| **Contacto + Mapa** | `https://tu-url.vercel.app/#/contacto` |
| **Admin** | `https://tu-url.vercel.app/#/admin` |
| **Nosotros** | `https://tu-url.vercel.app/#/nosotros` |

---

## 🆘 Solución de Problemas

### Error: "fatal: could not resolve host github.com"
- Verifica tu conexión a internet
- Intenta: `git config --global url."https://".insteadOf git://`

### Error: "Authentication failed"
- Regenera el token de GitHub
- Verifica que el token tenga permisos `repo`

### Vercel dice "Build failed"
- Revisa los Build Logs
- Asegúrate que `server.js` y `package.json` estén en la raíz
- Verifica que tengas `vercel.json` correctamente configurado

### El sitio se ve bien pero sin estilos
- Verifica que `public/css/styles.css` esté en el repositorio
- Revisa en Runtime Logs si hay errores

---

## 📞 Contacto y Soporte

- **Email:** atencion@yuskin.mx
- **Repositorio:** https://github.com/esmeraldaresendiz05-maker/yu-skin
- **Vercel Dashboard:** https://vercel.com/dashboard

---

**¡Listo! Tu tienda YU Skin estará en vivo en minutos! 🎉✨**
