import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Minus, Plus, ShoppingCart, Trash2, X } from "lucide-react";
import { useCart } from "@/context/CartContext";

function fmtUSD(v: number) {
  return `$${v.toFixed(2).replace(".", ",")}`;
}

/** Pestaña lateral del carrito inspirada en kokonutd/interactive-checkout:
 *  se despliega al agregar cualquier prenda y sincroniza en vivo con la encuesta de pedido (Página 7). */
export function CartDrawer() {
  const { items, cartOpen, setCartOpen, updateQty, removeItem, totalQty, totalAmount } = useCart();

  const goOrder = () => {
    setCartOpen(false);
    setTimeout(() => {
      document.getElementById("cleo")?.scrollIntoView({ behavior: "smooth" });
    }, 120);
  };

  return createPortal(
    <AnimatePresence>
      {cartOpen && (
        <div className="fixed inset-0 z-[80] flex justify-end" role="dialog" aria-modal="true" aria-label="Carrito de compras">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setCartOpen(false)}
            className="absolute inset-0 bg-black/55 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            className="relative z-10 flex h-full w-full max-w-[390px] flex-col border-l border-black/10 bg-white/95 text-neutral-900 shadow-2xl backdrop-blur-2xl"
          >
            <div className="flex items-center justify-between border-b border-black/8 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="grid size-9 place-items-center rounded-full bg-neutral-950 text-[#c5ff33]">
                  <ShoppingCart className="size-4" />
                </div>
                <div>
                  <h3 className="text-[15px] font-bold leading-tight text-neutral-950">Tu Carrito</h3>
                  <p className="text-xs text-neutral-500">
                    {totalQty === 1 ? "1 prenda seleccionada" : `${totalQty} prendas seleccionadas`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Cerrar carrito"
                className="grid size-9 place-items-center rounded-full text-neutral-500 transition hover:bg-black/6 hover:text-neutral-950"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto px-5 py-4">
              <AnimatePresence initial={false}>
                {items.length === 0 ? (
                  <div className="grid h-full min-h-[240px] place-items-center text-center">
                    <div>
                      <p className="text-sm font-medium text-neutral-500">Tu carrito está vacío</p>
                      <p className="mt-1 text-xs text-neutral-400">Explora los modelos y selecciona tu talla.</p>
                    </div>
                  </div>
                ) : (
                  items.map((item) => (
                    <motion.div
                      key={`${item.code}-${item.size}`}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 40 }}
                      className="flex items-center gap-3 rounded-2xl border border-black/8 bg-neutral-50/90 p-2.5"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-16 w-13 shrink-0 rounded-xl border border-black/5 bg-white object-contain p-1"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-bold text-neutral-950">{item.name}</p>
                            <p className="text-[11px] text-neutral-500">
                              Talla <strong className="text-neutral-900">{item.size}</strong> · {item.code}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(item.code, item.size)}
                            aria-label={`Eliminar ${item.name}`}
                            className="grid size-6 shrink-0 place-items-center rounded-full text-neutral-400 transition hover:bg-red-50 hover:text-red-500"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center gap-1 rounded-full border border-black/10 bg-white px-1 py-0.5">
                            <button
                              type="button"
                              onClick={() => updateQty(item.code, item.size, -1)}
                              aria-label="Disminuir cantidad"
                              className="grid size-6 place-items-center rounded-full text-neutral-700 transition hover:bg-black/6"
                            >
                              <Minus className="size-3" />
                            </button>
                            <span className="w-6 text-center text-xs font-semibold tabular-nums">{item.qty}</span>
                            <button
                              type="button"
                              onClick={() => updateQty(item.code, item.size, 1)}
                              aria-label="Aumentar cantidad"
                              className="grid size-6 place-items-center rounded-full text-neutral-700 transition hover:bg-black/6"
                            >
                              <Plus className="size-3" />
                            </button>
                          </div>
                          <span className="text-sm font-bold tabular-nums text-neutral-950">
                            {fmtUSD(item.qty * item.price)}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>

            <div className="border-t border-black/8 bg-white/95 px-5 py-4">
              <div className="mb-3 flex items-baseline justify-between">
                <span className="text-xs font-medium text-neutral-500">Subtotal estimado</span>
                <motion.span
                  key={totalAmount.toFixed(2)}
                  initial={{ scale: 0.94, opacity: 0.6 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-2xl font-bold tracking-tight tabular-nums text-neutral-950"
                >
                  {fmtUSD(totalAmount)}
                </motion.span>
              </div>
              <button
                type="button"
                onClick={goOrder}
                disabled={items.length === 0}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-neutral-950 text-sm font-bold text-[#c5ff33] shadow-lg transition hover:bg-neutral-800 active:scale-[0.98] disabled:opacity-40"
              >
                <span>Continuar al formulario de pedido</span>
                <ArrowRight className="size-4" />
              </button>
              <p className="mt-2 text-center text-[11px] text-neutral-400">
                Tus prendas se cargarán automáticamente en la ficha de pedido.
              </p>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
