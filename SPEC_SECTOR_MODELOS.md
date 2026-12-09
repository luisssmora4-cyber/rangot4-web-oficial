# Parámetros Definitivos · Sector 5: Modelos Existentes (Cápsula de Producto RangoT4)

Especificación aprobada por Luis Mora para implementar en `rangot4.com` (Página 5 · Modelos Existentes):

1. **Primer vistazo (cápsula cerrada en blanco puro `#FFFFFF`)**
   - **Flechas laterales (`‹` / `›`)** sobre la foto para alternar entre **Frente**, **Espalda** y **Toma cercana (Detalle de tela/cierre)**, con indicador discreto arriba a la izquierda (`Frente / Espalda / Detalle`) y ajuste automático de contraste sobre la toma macro.
   - **Precio (`Precio $55,99`)**: etiqueta pequeña y discreta `Precio` al lado del número para balance visual, animación rápida de conteo desde `$0,00` hasta el precio final al entrar en pantalla + aumento suave de escala al hacer hover (`scale(1.13)`).
   - **Botón `Detalles`**: efecto **`arihantcodes_1f7b8c4d/metal-button`** (aro metálico cromado fluido y ágil, no lento).
   - **Botón `+`** arriba a la derecha que gira 45° a `×` al desplegar la ficha.

2. **Estado desplegado (al presionar la cápsula o `Detalles`)**
   - Degradado oscuro suave desde abajo dejando limpia la zona superior de la prenda.
   - Orden exacto de la ficha (sin repetir el precio, ya visible afuera):
     1. Código de modelo en verde fluorescente `#c5ff33` (ej. `R4-CHQ-018`).
     2. Nombre del modelo en blanco bold (SF Pro Display).
     3. Descripción corta (2 líneas).
     4. **5 estrellas doradas (`★★★★★`)** con efecto animado de destello secuencial.
     5. Selector de tallas en una sola fila (`XS · S · M · L · XL · 2XL`, talla activa en `#c5ff33`).
     6. Sumador de cantidad (`− 1 +`) + botón **`Agregar`**.

3. **Botón `Agregar`**
   - Efecto **`badtzx0/star-button`** (`npx shadcn@latest add "https://21st.dev/r/badtzx0/star-button"`) adaptado con **haz y borde verde fluorescente (`#c5ff33`)** y constelación de estrellas sobre fondo negro obsidiana.

4. **Acción al pulsar `Agregar` (Carrito deslizable)**
   - En lugar del layout completo inline de `kokonutd/interactive-checkout`, al pulsar **`Agregar`** se despliega la **pestaña lateral del Carrito** con su misma estética fluida: miniatura de la chaqueta, nombre, talla y código, controles `− / +` y eliminar, subtotal animado en tiempo real y botón **`Continuar pedido →`** hacia el formulario de pedido.
