// Emails for a paid order: notice to the winery and confirmation to the customer.
// Pure (no network or keys) so it can be tested with `npm test`; sending is in stripe.ts.
import { euros } from './pedido.ts';
import type { PedidoConLineas } from './pedidos.ts';

export type Correo = { subject: string; html: string; text: string };

const BODEGA = 'Bodegas Galán Portero · Av. del Marqués de la Vega de Armijo, 76 · 14550 Montilla (Córdoba) · 957 66 42 37';

/** Name, address, and wines are written by the customer (or come from Stripe): always escaped. */
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function lineasHtml(p: PedidoConLineas): string {
  const fila = (a: string, b: string, fuerte = false) =>
    `<tr><td style="padding:6px 0;${fuerte ? 'font-weight:700;' : ''}">${a}</td><td style="padding:6px 0;text-align:right;white-space:nowrap;${fuerte ? 'font-weight:700;' : ''}">${b}</td></tr>`;
  return `<table role="presentation" width="100%" style="border-collapse:collapse;border-top:1px solid #ddd2c0;margin:16px 0">
${p.lineas.map((l) => fila(`${esc(l.nombre)} · ${esc(l.formato)} × ${l.unidades}`, euros(l.precio_cent * l.unidades))).join('\n')}
<tr><td colspan="2" style="border-top:1px solid #ddd2c0"></td></tr>
${fila('Subtotal', euros(p.subtotal_cent))}
${fila('Shipping', p.envio_cent ? euros(p.envio_cent) : 'Free')}
${fila('Total (VAT included)', euros(p.total_cent), true)}
</table>`;
}

const lineasTexto = (p: PedidoConLineas) =>
  [
    ...p.lineas.map((l) => `- ${l.nombre} · ${l.formato} × ${l.unidades}: ${euros(l.precio_cent * l.unidades)}`),
    `Subtotal: ${euros(p.subtotal_cent)}`,
    `Shipping: ${p.envio_cent ? euros(p.envio_cent) : 'Free'}`,
    `Total (VAT included): ${euros(p.total_cent)}`,
  ].join('\n');

const destino = (p: PedidoConLineas) => [p.envio_nombre, p.envio_direccion].filter(Boolean).join(', ') || '(no address)';

function marco(titulo: string, cuerpo: string, boton: { texto: string; href: string }): string {
  return `<!doctype html><html lang="en"><body style="margin:0;background:#f6f2ea;color:#171412;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5">
<div style="max-width:560px;margin:0 auto;padding:32px 20px">
<p style="margin:0 0 24px;font-family:Georgia,serif;font-size:14px;letter-spacing:2px;text-transform:uppercase">Bodegas Galán Portero</p>
<h1 style="margin:0 0 16px;font-size:26px;line-height:1.2">${titulo}</h1>
${cuerpo}
<p style="margin:28px 0"><a href="${esc(boton.href)}" style="display:inline-block;background:#171412;color:#f6f2ea;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px">${boton.texto}</a></p>
<p style="margin:32px 0 0;font-size:12px;color:#6b6258">${BODEGA.replace('957 66 42 37', '957&nbsp;66&nbsp;42&nbsp;37')}<br>Alcohol sold only to persons over 18 years of age.</p>
</div></body></html>`;
}

export function correoBodega(p: PedidoConLineas, origen: string): Correo {
  const href = `${origen}/admin/pedidos/${p.id}`;
  const cliente = p.envio_nombre || p.cliente || p.email;
  return {
    subject: `New order no. ${p.id} · ${euros(p.total_cent)}`,
    html: marco(
      `New order no. ${p.id}`,
      `<p style="margin:0">Paid by card. It needs to be prepared and shipped.</p>
<p style="margin:16px 0 0"><strong>Customer:</strong> ${esc(cliente)} · <a href="mailto:${esc(p.email)}" style="color:#171412">${esc(p.email)}</a><br>
<strong>Ship to:</strong> ${esc(destino(p))}</p>
${lineasHtml(p)}
<p style="margin:0;color:#4a423a">When you ship it, mark it as "shipped" in the panel. If you reply to this email, you'll be writing to the customer.</p>`,
      { texto: 'Open the order in the panel', href },
    ),
    text: `New order no. ${p.id} (paid). It needs to be prepared and shipped.

Customer: ${cliente} <${p.email}>
Ship to: ${destino(p)}

${lineasTexto(p)}

Panel: ${href}`,
  };
}

export function correoCliente(p: PedidoConLineas, origen: string): Correo {
  const href = `${origen}/cuenta/pedidos/${p.id}`;
  const nombre = p.envio_nombre?.split(' ')[0] || p.cliente?.split(' ')[0];
  return {
    subject: `Your order no. ${p.id} is confirmed`,
    html: marco(
      `Thank you${nombre ? `, ${esc(nombre)}` : ''}!`,
      `<p style="margin:0">We have received payment for your order no. ${p.id}. We'll prepare it at the winery, in Montilla.</p>
<p style="margin:16px 0 0"><strong>Shipping to:</strong> ${esc(destino(p))}</p>
${lineasHtml(p)}
<p style="margin:0;color:#4a423a">Any questions? Reply to this email and we'll get back to you from the winery.</p>`,
      { texto: 'View my order', href },
    ),
    text: `Thank you${nombre ? `, ${nombre}` : ''}! We have received payment for your order no. ${p.id}. We'll prepare it at the winery, in Montilla.

Shipping to: ${destino(p)}

${lineasTexto(p)}

View your order: ${href}
Any questions? Reply to this email.

${BODEGA}`,
  };
}