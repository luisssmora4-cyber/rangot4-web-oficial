# Envío de fichas por WhatsApp

El botón abre el chat de Juan con el resumen y un enlace temporal a la ficha PDF y al comprobante. WhatsApp no admite adjuntar archivos mediante enlaces `wa.me`. El usuario debe pulsar Enviar en WhatsApp.

## Vista previa local

Vite guarda los archivos de prueba en una carpeta temporal del equipo. Los enlaces de localhost solo funcionan en ese equipo. No se envían archivos a Drive desde la vista previa.

## Activación en producción

1. Crear una carpeta privada de Drive para los archivos de fichas.
2. En las propiedades del proyecto de Apps Script, establecer `ORDER_FILES_FOLDER_ID` con el ID de la carpeta y `ORDER_FILES_SECRET` con un secreto aleatorio de al menos 32 caracteres.
3. Actualizar la implementación web del script con `google-apps-script-sheets.gs` y autorizar acceso a Drive.
4. En Vercel, configurar el mismo `ORDER_FILES_SECRET` y `GOOGLE_SHEETS_WEBHOOK_URL` con la URL de la aplicación web.
5. Configurar `VITE_PAYMENT_BANK`, `VITE_PAYMENT_PHONE` y `VITE_PAYMENT_ID` para la compilación.
6. Programar `cleanupOrderFiles` diariamente en Apps Script para borrar archivos de más de 8 días.

El enlace vence a los 7 días. Quien tenga el enlace puede descargar ambos archivos durante ese plazo. Mantener privada la carpeta de Drive y proteger el secreto. El sistema no verifica abonos bancarios. Antes de abrir al público, configurar también el servicio de identidad y pagos de Texturas. La emisión local de códigos es una simulación.

## PDF con comprobante y WhatsApp Business

Al cargar el comprobante se incorpora como última página del PDF firmado. La descarga local incluye ambos. WhatsApp Business solicita dos mensajes, el PDF y el resumen de texto sin enlaces. El comprobante no se envía como imagen independiente.

Configurar en Vercel `WHATSAPP_GRAPH_VERSION`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_ORDER_TO`, `WHATSAPP_DOCUMENT_TEMPLATE`, `WHATSAPP_TEXT_TEMPLATE` y `WHATSAPP_TEMPLATE_LANGUAGE` (por defecto es). También se requiere el almacenamiento privado anterior.

Crear y obtener aprobación de dos plantillas en Meta. La primera lleva cabecera DOCUMENT y un parámetro de cuerpo, el folio. La segunda es de texto y lleva los ocho parámetros del resumen indicados abajo. El destinatario debe haber aceptado recibir mensajes. Configurar el idioma exacto aprobado.

Texto propuesto para el documento

    Ficha técnica {{1}}. El comprobante de pago está incluido al final.

Texto propuesto para el resumen

    FICHA TÉCNICA
    {{1}}

    CLIENTE
    {{2}}

    PRENDAS
    {{3}}

    PAGO
    Total estimado {{4}}

    CONTACTO
    Correo {{5}}
    Teléfono {{6}}

    PRODUCCIÓN
    {{7}}

    COMENTARIOS
    {{8}}

Añadir límites de uso persistentes y revisar estados de entrega mediante webhooks de Meta antes de producción. La vista local no envía mensajes empresariales. Sin configuración empresarial, descargar el PDF y adjuntarlo manualmente al chat directo.
