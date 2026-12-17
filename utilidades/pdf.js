const PDFDocument = require('pdfkit');

// TODO [Punto 7] Reporte PDF de la factura (GET /api/facturas/:id/pdf).
// Genera el PDF de una factura en memoria (no escribe archivos).

const A4 = { ancho: 595.28, alto: 841.89 };
const MARGEN = 45;
const ANCHO_UTIL = A4.ancho - MARGEN * 2;

function dinero(valor) {
  const numero = Number(valor) || 0;
  return `Bs. ${numero.toLocaleString('es-PY', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function cantidad(valor) {
  const numero = Number(valor) || 0;
  return Number.isInteger(numero) ? String(numero) : numero.toFixed(2);
}

function dibujarEncabezadoTabla(doc, y) {
  doc.rect(MARGEN, y, ANCHO_UTIL, 22).fill('#f3f4f6');

  doc.fillColor('#374151').font('Helvetica-Bold').fontSize(9);
  doc.text('Descripción', MARGEN + 8, y + 7);
  doc.text('Cant.', 305, y + 7, { width: 50, align: 'right' });
  doc.text('P. unitario', 360, y + 7, { width: 80, align: 'right' });
  doc.text('Subtotal', 445, y + 7, { width: 97, align: 'right' });

  return y + 22;
}

// TODO: [07] Reporte de factura generado dinámicamente en PDF (PDFKit)
function generarFacturaPDF(factura) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: MARGEN, bufferPages: true });
    const partes = [];

    doc.on('data', (parte) => partes.push(parte));
    doc.on('end', () => resolve(Buffer.concat(partes)));
    doc.on('error', reject);

    // Encabezado
    doc.font('Helvetica-Bold').fontSize(22).fillColor('#111827');
    doc.text('TiendaPO', MARGEN, MARGEN);

    doc.font('Helvetica').fontSize(9).fillColor('#6b7280');
    doc.text('Plotter y fotocopias', MARGEN, MARGEN + 29);

    doc.font('Helvetica-Bold').fontSize(15).fillColor('#111827');
    doc.text(`Factura #${factura.id}`, MARGEN, MARGEN + 6, {
      width: ANCHO_UTIL,
      align: 'right',
    });

    doc.font('Helvetica').fontSize(10).fillColor('#374151');
    doc.text(`Fecha: ${factura.fecha}`, MARGEN, MARGEN + 62);
    doc.text(`CI: ${factura.ci || 'Consumidor final'}`, MARGEN, MARGEN + 78);
    doc.text(`Estado: ${factura.estado}`, MARGEN, MARGEN + 94);

    if (factura.estado === 'anulada') {
      doc.save();
      doc.fillColor('#dc2626').fillOpacity(0.12);
      doc.font('Helvetica-Bold').fontSize(60);
      doc.text('ANULADA', MARGEN, 330, {
        width: ANCHO_UTIL,
        align: 'center',
        angle: 0,
      });
      doc.restore();
    }

    let y = dibujarEncabezadoTabla(doc, 175);
    doc.font('Helvetica').fontSize(9).fillColor('#111827');

    for (const item of factura.items) {
      if (y > 730) {
        doc.addPage();
        y = dibujarEncabezadoTabla(doc, MARGEN);
        doc.font('Helvetica').fontSize(9).fillColor('#111827');
      }

      doc.text(String(item.descripcion), MARGEN + 8, y + 6, {
        width: 245,
        height: 14,
        ellipsis: true,
        lineBreak: false,
      });
      doc.text(cantidad(item.cantidad), 305, y + 6, { width: 50, align: 'right' });
      doc.text(dinero(item.precio_unitario), 360, y + 6, {
        width: 80,
        align: 'right',
      });
      doc.text(dinero(item.subtotal), 445, y + 6, {
        width: 97,
        align: 'right',
      });

      y += 20;
      doc
        .moveTo(MARGEN, y)
        .lineTo(MARGEN + ANCHO_UTIL, y)
        .strokeColor('#f3f4f6')
        .lineWidth(0.5)
        .stroke();
    }

    // Totales
    let yTotales = y + 14;

    doc.font('Helvetica').fontSize(10).fillColor('#374151');
    doc.text('Subtotal', 360, yTotales, { width: 70 });
    doc.text(dinero(factura.subtotal), 430, yTotales, {
      width: 120,
      align: 'right',
    });
    yTotales += 16;

    if (Number(factura.descuento) > 0) {
      doc.text('Descuento', 360, yTotales, { width: 70 });
      doc.text(`- ${dinero(factura.descuento)}`, 430, yTotales, {
        width: 120,
        align: 'right',
      });
      yTotales += 16;
    }

    doc
      .moveTo(360, yTotales + 2)
      .lineTo(550, yTotales + 2)
      .strokeColor('#d1d5db')
      .lineWidth(0.8)
      .stroke();

    doc.font('Helvetica-Bold').fontSize(13).fillColor('#111827');
    doc.text('Total', 360, yTotales + 9, { width: 70 });
    doc.text(dinero(factura.total), 430, yTotales + 9, {
      width: 120,
      align: 'right',
    });

    // Pie de página en todas las hojas
    const rango = doc.bufferedPageRange();
    for (let i = 0; i < rango.count; i += 1) {
      doc.switchToPage(rango.start + i);
      doc.font('Helvetica').fontSize(8).fillColor('#9ca3af');
      doc.text(
        `TiendaPO · Gracias por su compra · Página ${i + 1} de ${rango.count}`,
        MARGEN,
        A4.alto - 40,
        { width: ANCHO_UTIL, align: 'center' }
      );
    }

    doc.end();
  });
}

module.exports = { generarFacturaPDF };
