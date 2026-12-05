import { api } from '../api.js';
import { renderOfficialVerticalLogo } from '../logo.js';
import { escapeHtml, showToast, store } from '../store.js';

export async function renderCategoriesView(container) {
  const { categories } = await api.getCategories();
  container.innerHTML = `
    <section class="section-block">
      <div class="container">
        <div class="section-header">
          <div>
            <h1 class="section-title">Categorías de cuidado facial</h1>
            <p class="section-subtitle">Cada categoría organiza el catálogo para ayudarte a encontrar el producto adecuado según el paso que buscas</p>
          </div>
        </div>

        <div class="info-grid-3">
          ${categories.map((c) => `
            <div class="info-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                  <span class="step-num">${escapeHtml(c.step_number)}</span>
                  <span class="status-pill">${escapeHtml(c.macro_step)}</span>
                </div>
                <h2 style="font-size:1.6rem;color:var(--brand-primary);margin-bottom:8px;">${escapeHtml(c.name)}</h2>
                <p style="font-size:0.86rem;color:var(--text-secondary);">${escapeHtml(c.description)}</p>
              </div>
              <div style="display:flex;align-items:center;justify-content:space-between;padding-top:12px;border-top:1px solid var(--border-light);">
                <span style="font-size:0.8rem;color:var(--text-muted);">${c.product_count} producto(s)</span>
                <button class="btn btn-primary btn-sm" data-cat-go="${escapeHtml(c.slug)}">Explorar &rsaquo;</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </section>
  `;

  container.querySelectorAll('[data-cat-go]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.catalogFilters = { category: btn.dataset.catGo, step: '', brand: '', search: '', sort: 'featured' };
      window.location.hash = '#/catalogo';
    });
  });
}

export function renderPromotionsView(container) {
  container.innerHTML = `
    <section class="section-block">
      <div class="container">
        <div class="section-header">
          <div>
            <h1 class="section-title">Promociones vigentes</h1>
            <p class="section-subtitle">Cupones activos que puedes aplicar directamente en tu carrito o al confirmar tu pedido</p>
          </div>
        </div>

        <div class="info-grid-2" style="margin-bottom:28px;">
          <div class="nude-banner" style="padding:28px;">
            <span class="hero-eyebrow">CUPÓN DE BIENVENIDA</span>
            <h2 style="font-size:2.1rem;margin-bottom:8px;">10% de descuento</h2>
            <p style="font-size:0.9rem;color:var(--text-secondary);margin-bottom:16px;">
              Aplica el código <strong>YUSKIN10</strong> en el resumen de compra para recibir un 10% de descuento en tu pedido.
            </p>
            <button class="btn btn-primary btn-sm" data-copy-code="YUSKIN10">Copiar código YUSKIN10</button>
          </div>
          <div class="nude-banner" style="padding:28px;background:#F2E6DF;">
            <span class="hero-eyebrow">ESENCIA &amp; SÉRUMS</span>
            <h2 style="font-size:2.1rem;margin-bottom:8px;">15% de descuento</h2>
            <p style="font-size:0.9rem;color:var(--text-secondary);margin-bottom:16px;">
              Utiliza el código <strong>ESENCIA15</strong> al confirmar tu pedido y aprovecha esta promoción activa en tienda.
            </p>
            <button class="btn btn-primary btn-sm" data-copy-code="ESENCIA15">Copiar código ESENCIA15</button>
          </div>
        </div>

        <div class="disclaimer-box">
          <strong>Transparencia promocional:</strong> Todas las promociones mostradas corresponden a códigos verificados en el sistema de YU Skin y se validan en el servidor antes de confirmar el pedido.
        </div>
      </div>
    </section>
  `;

  container.querySelectorAll('[data-copy-code]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const code = btn.dataset.copyCode;
      navigator.clipboard?.writeText(code).catch(() => {});
      showToast(`Código ${code} copiado. Úsalo al confirmar tu compra.`);
    });
  });
}

export function renderAboutView(container) {
  container.innerHTML = `
    <section class="section-block">
      <div class="container">
        <div class="nude-banner" style="display:grid;grid-template-columns:1fr auto;gap:28px;align-items:center;margin-bottom:32px;">
          <div>
            <span class="hero-eyebrow">IDENTIDAD CORPORATIVA YU SKIN</span>
            <h1 class="section-title" style="font-size:2.6rem;margin-bottom:10px;">Tu piel, tu esencia</h1>
            <p style="font-size:0.94rem;color:var(--text-secondary);max-width:660px;">
              YU Skin es una tienda virtual multimarca enfocada en la comercialización de productos para el cuidado facial.
              Reunimos opciones de marcas coreanas y dermatológicas reconocidas en un espacio ordenado, elegante y fácil de consultar desde cualquier dispositivo.
            </p>
          </div>
          <div style="background:#fff;padding:24px 32px;border-radius:16px;border:1px solid var(--border-light);text-align:center;">
            ${renderOfficialVerticalLogo(84)}
          </div>
        </div>

        <div class="info-grid-2" style="margin-bottom:28px;">
          <div class="info-card">
            <h3>Nuestra Misión</h3>
            <p style="font-size:0.88rem;color:var(--text-secondary);">
              Ofrecer productos para el cuidado facial de diferentes marcas nacionales e internacionales, brindando variedad para limpiar,
              hidratar y proteger la piel junto con información clara para que cada cliente conozca sus características antes de comprar.
            </p>
          </div>
          <div class="info-card">
            <h3>Nuestra Visión</h3>
            <p style="font-size:0.88rem;color:var(--text-secondary);">
              Convertir a YU Skin en una tienda en línea reconocida y confiable por su variedad de productos, atención cercana,
              experiencia digital sencilla y una identidad visual cálida y profesional.
            </p>
          </div>
        </div>

        <div class="info-card" style="margin-bottom:28px;">
          <h3>Valores que orientan nuestra comunicación</h3>
          <div class="info-grid-3" style="margin-top:14px;">
            <div>
              <strong>Elegancia y Modernidad</strong>
              <p style="font-size:0.82rem;color:var(--text-secondary);margin-top:4px;">Diseños limpios, tipografías equilibradas y navegación adaptable a celular y computadora.</p>
            </div>
            <div>
              <strong>Confianza y Cercanía</strong>
              <p style="font-size:0.82rem;color:var(--text-secondary);margin-top:4px;">Datos claros, precios visibles y mensajes amables sin expresiones complicadas.</p>
            </div>
            <div>
              <strong>Responsabilidad</strong>
              <p style="font-size:0.82rem;color:var(--text-secondary);margin-top:4px;">No aseguramos resultados médicos ni atribuimos propiedades no verificadas a los productos.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

export function renderContactView(container) {
  container.innerHTML = `
    <section class="section-block">
      <div class="container">
        <div class="section-header">
          <div>
            <h1 class="section-title">Contacto y atención al cliente</h1>
            <p class="section-subtitle">Resolvemos tus dudas sobre productos, disponibilidad y seguimiento de pedidos</p>
          </div>
        </div>

        <div class="checkout-grid">
          <form class="info-card" id="contact-form">
            <h3>Envíanos un mensaje</h3>
            <div class="form-group" style="margin-top:14px;">
              <label for="contact-name">Nombre completo</label>
              <input type="text" id="contact-name" class="input-control" required value="${escapeHtml(store.user?.name || '')}">
            </div>
            <div class="form-group">
              <label for="contact-email">Correo electrónico</label>
              <input type="email" id="contact-email" class="input-control" required value="${escapeHtml(store.user?.email || '')}">
            </div>
            <div class="form-group">
              <label for="contact-subject">Asunto</label>
              <input type="text" id="contact-subject" class="input-control" placeholder="Consulta sobre producto o pedido" required>
            </div>
            <div class="form-group">
              <label for="contact-message">Mensaje</label>
              <textarea id="contact-message" rows="4" class="textarea-control" placeholder="¿En qué podemos ayudarte?" required></textarea>
            </div>
            <button type="submit" class="btn btn-primary">Enviar mensaje</button>
          </form>

          <div class="info-card">
            <h3>Información de atención</h3>
            <p style="font-size:0.88rem;color:var(--text-secondary);margin-bottom:16px;">
              Nuestro equipo atiende consultas digitales sobre características generales del catálogo, estados de pedido y cobertura de envíos.
            </p>
            <div style="display:flex;flex-direction:column;gap:12px;font-size:0.86rem;">
              <div><strong>Cobertura principal:</strong> Estado de México, Ciudad de México y envíos nacionales.</div>
              <div><strong>Horario de atención digital:</strong> Lunes a Viernes de 9:00 a 18:00 hrs.</div>
              <div><strong>Correo de contacto:</strong> atencion@yuskin.mx</div>
            </div>
            <div class="disclaimer-box" style="margin-top:20px;">
              Si tienes dudas relacionadas con una condición particular de la piel, recuerda acudir siempre con orientación dermatológica profesional.
            </div>
          </div>
        </div>

        <div style="margin-top:40px;">
          <h2 class="section-title" style="margin-bottom:20px; font-size:1.8rem;">Ubicación</h2>
          <div class="map-container">
            <iframe 
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3758.6724637638316!2d-99.0479!3d25.513611!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x85d1e1f1f1f1f1f1%3A0x0!2sAv%20de%20las%20Am%C3%A9ricas%2C%20Ecatepec%2C%20M%C3%A9xico!5e0!3m2!1ses!2smx!4v1704067200000" 
              width="100%" 
              height="450" 
              style="border:0;border-radius:16px;" 
              allowfullscreen="" 
              loading="lazy" 
              referrerpolicy="no-referrer-when-downgrade"
              title="Ubicación de YU Skin en Avenida de las Américas, Ecatepec"
            ></iframe>
          </div>
          <div style="margin-top:20px;padding:20px;background:linear-gradient(135deg, var(--brand-nude-soft) 0%, #FCEEE7 100%);border-radius:16px;border:2px solid var(--brand-primary);text-align:center;">
            <p style="font-size:0.9rem;color:var(--text-main);"><strong>📍 Ubicación:</strong></p>
            <p style="font-size:0.88rem;color:var(--text-secondary);margin-top:8px;"><strong>Avenida de las Américas, Ecatepec, Estado de México</strong></p>
            <p style="font-size:0.85rem;color:var(--text-muted);margin-top:6px;">También realizamos envíos a todo México desde CDMX y Área Metropolitana</p>
          </div>
        </div>
      </div>
    </section>
  `;

  document.getElementById('contact-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await api.sendContact({
        name: document.getElementById('contact-name').value,
        email: document.getElementById('contact-email').value,
        subject: document.getElementById('contact-subject').value,
        message: document.getElementById('contact-message').value
      });
      showToast(res.message);
      e.target.reset();
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

export function renderPoliciesView(container) {
  container.innerHTML = `
    <section class="section-block policy-page">
      <div class="container">
        <div class="policy-hero">
          <span class="eyebrow">YU SKIN · INFORMACIÓN CLARA</span>
          <h1 class="section-title">Políticas de la tienda</h1>
          <p class="section-subtitle">Consulta cómo usamos tus datos, cómo funcionan los pedidos y qué hacer si necesitas ayuda.</p>
        </div>
        <div class="policy-notice"><strong>Información importante:</strong> Esta tienda está configurada como proyecto y todavía no procesa cobros reales. Antes de publicar estas políticas como definitivas, YU Skin debe confirmar su identidad legal y domicilio, así como los plazos de entrega, operador logístico y proceso de devolución. Esta información no limita los derechos que te reconoce la ley.</div>
        <nav class="policy-index" aria-label="Índice de políticas">
          <a href="#/politicas#privacidad">Privacidad</a><a href="#/politicas#compras">Compras y pagos</a><a href="#/politicas#envios">Envíos</a><a href="#/politicas#devoluciones">Cambios y devoluciones</a><a href="#/politicas#cancelaciones">Cancelaciones</a><a href="#/politicas#productos">Productos</a><a href="#/politicas#contacto-politicas">Contacto</a>
        </nav>
        <div class="policy-content">
          <article class="policy-card" id="privacidad"><span class="policy-number">01</span><div><h2>Aviso de privacidad</h2><p><strong>Responsable:</strong> YU Skin. Para dudas o solicitudes sobre tus datos, escribe a <a href="mailto:atencion@yuskin.mx">atencion@yuskin.mx</a>.</p><p>Podemos recopilar nombre, correo, teléfono y dirección cuando creas una cuenta o preparas un pedido, y nombre, correo y mensaje cuando usas el formulario de contacto. Usamos esos datos para gestionar la cuenta, registrar pedidos, responder consultas y dar seguimiento a la tienda.</p><p>El sistema guarda los datos en la base de datos del sitio y utiliza una cookie técnica de sesión para iniciar sesión. Las contraseñas se almacenan protegidas mediante un proceso de hash; nunca incluyas datos financieros sensibles en mensajes. El módulo actual no cobra ni procesa tarjetas.</p><p>Puedes solicitar acceso, corrección o eliminación de tus datos, así como retirar tu consentimiento cuando corresponda, escribiendo al correo indicado. Verificaremos la solicitud y atenderemos los derechos aplicables. Conservaremos la información solo durante el tiempo necesario para los fines descritos o para cumplir obligaciones aplicables.</p></div></article>
          <article class="policy-card" id="compras"><span class="policy-number">02</span><div><h2>Compras y pagos</h2><p>Antes de confirmar, revisa productos, cantidades, dirección, descuentos, costo de envío y total. Los precios se muestran en pesos mexicanos (MXN). La confirmación actual registra una orden, pero <strong>no representa un cobro ni confirma un pago</strong>: no hay pasarela de pago activa.</p><p>Una vez que los pagos reales estén habilitados, se informarán aquí los medios disponibles y las condiciones de confirmación. No envíes efectivo ni datos de tarjeta por correo o formulario.</p></div></article>
          <article class="policy-card" id="envios"><span class="policy-number">03</span><div><h2>Envíos y entrega</h2><p>La tienda muestra cobertura nacional, incluido CDMX y Estado de México. El envío estándar configurado es de <strong>$99 MXN</strong> y es gratis en pedidos desde <strong>$899 MXN</strong>, sujeto al cálculo que aparece al finalizar la compra.</p><p>El sitio aún no publica transportista ni plazo estimado. Confirma esos datos con atención antes de realizar una compra real. Asegúrate de que la dirección y datos de contacto sean correctos; si necesitas corregirlos, escríbenos cuanto antes con tu número de pedido.</p></div></article>
          <article class="policy-card" id="devoluciones"><span class="policy-number">04</span><div><h2>Cambios, devoluciones y reembolsos</h2><p>Si recibes un artículo equivocado, incompleto, dañado o con algún defecto, contáctanos en <a href="mailto:atencion@yuskin.mx">atencion@yuskin.mx</a> e incluye tu número de pedido y una descripción del problema. Conserva el producto y su empaque mientras revisamos el caso.</p><p>En compras realizadas por medios a distancia, la legislación mexicana contempla el derecho de revocar el consentimiento dentro de los cinco días hábiles siguientes a la entrega del bien, en los términos del artículo 56 de la Ley Federal de Protección al Consumidor. Para ejercerlo, contacta a atención al cliente cuanto antes; se te indicará cómo devolver el artículo y tramitar el reintegro aplicable.</p><p>La higiene y el estado del sello pueden ser relevantes para cambios voluntarios de productos abiertos, pero no eliminan los derechos legales del consumidor. Los plazos operativos, costos de retorno y método de reembolso se confirmarán al habilitar ventas reales; ninguna regla de esta página limita derechos previstos por la ley.</p></div></article>
          <article class="policy-card" id="cancelaciones"><span class="policy-number">05</span><div><h2>Cancelaciones y problemas con pedidos</h2><p>Para solicitar un cambio o cancelación, escribe cuanto antes a atención al cliente con el número de pedido. Si el pedido aún no se ha preparado o enviado, revisaremos la solicitud y te informaremos el resultado. Cuando ya esté en tránsito, te indicaremos las opciones disponibles conforme a la ley y a las condiciones del servicio.</p></div></article>
          <article class="policy-card" id="productos"><span class="policy-number">06</span><div><h2>Información de productos</h2><p>Las fichas describen características generales proporcionadas por los fabricantes y son informativas; pueden existir cambios de empaque o fórmula. Revisa ingredientes, modo de uso y advertencias del producto. Si tienes una condición de piel, alergia o duda médica, consulta a un profesional de salud. Ningún producto garantiza resultados iguales para todas las personas.</p></div></article>
          <article class="policy-card" id="contacto-politicas"><span class="policy-number">07</span><div><h2>Atención al cliente</h2><p>Correo: <a href="mailto:atencion@yuskin.mx">atencion@yuskin.mx</a>. Horario publicado: lunes a viernes, de 9:00 a 18:00. Incluye el número de pedido cuando tu consulta esté relacionada con una compra.</p></div></article>
        </div>
        <p class="policy-updated">Información del sitio revisada el 4 de diciembre de 2026.</p>
      </div>
    </section>`;
}
