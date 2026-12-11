import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Minus, Plus, ShoppingCart, Trash2, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { MAX_ORDER_QTY } from "@/data/catalog";
import { useBcvRate } from "@/hooks/useBcvRate";

function fmtUSD(v: number) {
  return `$${v.toFixed(2).replace(".", ",")}`;
}

function fmtBs(usd: number, rate: number | null) {
  return rate ? `Bs. ${new Intl.NumberFormat("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(usd * rate)}` : "BCV al confirmar";
}

/** Pestaña lateral del carrito agrupada por modelo:
 *  una sola miniatura por chaqueta/textura y debajo cada talla con su sumador editable (hasta 5.000 uds). */
export function CartDrawer() {
  const { groupedItems, cartOpen, setCartOpen, updateQty, setQty, removeItem, removeModel, totalQty, totalAmount } =
    useCart();
  const { value: bcvRate, updatedAt: bcvUpdatedAt } = useBcvRate();

  const goOrder = () => {
    setCartOpen(false);
    setTimeout(() => {
      document.getElementById("cleo")?.scrollIntoView({ behavior: "smooth" });
    }, 120);
  };

  return createPortal(
    <AnimatePresence>
      {cartOpen && (
        <div
          className="fixed inset-0 z-[80] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Carrito de compras"
        >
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
            className="relative z-10 flex h-full w-full max-w-[410px] flex-col border-l border-black/10 bg-white/96 text-neutral-900 shadow-2xl backdrop-blur-2xl"
          >
            <div className="flex items-center justify-between border-b border-black/8 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="grid size-9 place-items-center rounded-full bg-neutral-950 text-[#c5ff33]">
                  <ShoppingCart className="size-4" />
                </div>
                <div>
                  <h3 className="text-[15px] font-bold leading-tight text-neutral-950">Tu Carrito</h3>
                  <p className="text-xs text-neutral-500">
                    {totalQty === 1 ? "1 unidad" : `${totalQty.toLocaleString("es-VE")} unidades`} ·{" "}
                    {groupedItems.length === 1 ? "1 modelo" : `${groupedItems.length} modelos`}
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

            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-5">
              <AnimatePresence initial={false}>
                {groupedItems.length === 0 ? (
                  <div className="grid h-full min-h-[240px] place-items-center text-center">
                    <div>
                      <p className="text-sm font-medium text-neutral-500">Tu carrito está vacío</p>
                      <p className="mt-1 text-xs text-neutral-400">
                        Explora los modelos o texturas exclusivas y selecciona tus tallas.
                      </p>
                    </div>
                  </div>
                ) : (
                  groupedItems.map((group) => (
                    <motion.div
                      key={group.code}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 40 }}
                      className="rounded-2xl border border-black/10 bg-neutral-50/95 p-3 shadow-xs"
                    >
                      {/* Encabezado único del modelo (sin repetir la imagen aunque tenga varias tallas) */}
                      <div className="flex items-center gap-3">
                        {group.image ? (
                          <img
                            src={group.image}
                            alt={group.name}
                            className={`h-16 w-14 shrink-0 rounded-xl border border-black/6 bg-white ${
                              group.isTexture ? "object-cover" : "object-contain p-1"
                            }`}
                          />
                        ) : (
                          <div className="grid h-16 w-14 shrink-0 place-items-center rounded-xl border border-dashed border-black/15 bg-white p-1 text-center">
                            <span className="text-[8.5px] font-bold uppercase leading-tight text-neutral-400">
                              {group.code}
                            </span>
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-400">
                                {group.code}
                              </span>
                              <p className="truncate text-[14px] font-bold leading-tight text-neutral-950">
                                {group.name}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeModel(group.code)}
                              aria-label={`Eliminar modelo ${group.name}`}
                              className="grid size-6 shrink-0 place-items-center rounded-full text-neutral-400 transition hover:bg-red-50 hover:text-red-500"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                          <div className="mt-1 flex items-center justify-between text-xs">
                            <span className="font-medium text-neutral-500">
                              {group.totalQty.toLocaleString("es-VE")} ud{group.totalQty === 1 ? "" : "s"} ·{" "}
                              {group.entries.length} {group.entries.length === 1 ? "talla" : "tallas"}
                            </span>
                            <span className="text-right">
                              <span className="block font-bold tabular-nums text-neutral-950">{fmtUSD(group.subtotal)}</span>
                              <span className="block text-[9px] text-neutral-500">{fmtBs(group.subtotal, bcvRate)}</span>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Desglose compacto y visible de tallas + cantidades editables hasta 5.000 */}
                      <div className="mt-2.5 space-y-1.5 border-t border-black/8 pt-2.5">
                        {group.entries.map((entry) => (
                          <div
                            key={entry.size}
                            className="flex items-center justify-between gap-2 rounded-xl bg-white px-2.5 py-1.5 border border-black/6"
                          >
                            <div className="flex items-center gap-2">
                              <span className="inline-flex min-w-[44px] justify-center rounded-full bg-neutral-950 px-2 py-0.5 text-[11px] font-bold text-[#c5ff33]">
                                {entry.size}
                              </span>
                              <span className="text-[11px] text-neutral-500">
                                {fmtUSD(entry.qty * group.price)}
                              </span>
                            </div>

                            <div className="flex items-center gap-1">
                              <div className="flex items-center rounded-full border border-black/12 bg-neutral-50 px-0.5 py-0.5">
                                <button
                                  type="button"
                                  onClick={() => updateQty(group.code, entry.size, -1)}
                                  aria-label={`Restar talla ${entry.size}`}
                                  className="grid size-6 place-items-center rounded-full text-neutral-700 transition hover:bg-black/8"
                                >
                                  <Minus className="size-3" />
                                </button>
                                <input
                                  type="number"
                                  min={1}
                                  max={MAX_ORDER_QTY}
                                  value={entry.qty}
                                  onChange={(e) => {
                                    const n = Number.parseInt(e.target.value, 10);
                                    if (!Number.isNaN(n)) setQty(group.code, entry.size, n);
                                  }}
                                  aria-label={`Cantidad talla ${entry.size}`}
                                  className="w-12 bg-transparent text-center text-xs font-bold tabular-nums text-neutral-950 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => updateQty(group.code, entry.size, 1)}
                                  aria-label={`Sumar talla ${entry.size}`}
                                  className="grid size-6 place-items-center rounded-full text-neutral-700 transition hover:bg-black/8"
                                >
                                  <Plus className="size-3" />
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeItem(group.code, entry.size)}
                                aria-label={`Quitar talla ${entry.size}`}
                                className="grid size-6 place-items-center rounded-full text-neutral-400 transition hover:bg-red-50 hover:text-red-500"
                              >
                                <X className="size-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>

            <div className="border-t border-black/8 bg-white/95 px-5 py-4">
              <div className="mb-3 flex items-baseline justify-between">
                <div>
                  <span className="block text-xs font-medium text-neutral-500">Subtotal estimado</span>
                  <span className="text-[10.5px] text-neutral-400">Capacidad hasta 5.000 uds por modelo</span>
                  <span className="mt-0.5 block text-[10px] text-neutral-500" title={bcvUpdatedAt ? `Tasa consultada ${new Date(bcvUpdatedAt).toLocaleDateString("es-VE")}` : undefined}>
                    {fmtBs(totalAmount, bcvRate)} · tasa referencial
                  </span>
                </div>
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
                disabled={groupedItems.length === 0}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-neutral-950 text-sm font-bold text-[#c5ff33] shadow-lg transition hover:bg-neutral-800 active:scale-[0.98] disabled:opacity-40"
              >
                <span>Continuar al formulario de pedido</span>
                <ArrowRight className="size-4" />
              </button>
              <p className="mt-2 text-center text-[11px] text-neutral-400">
                Tus modelos, tallas y colores se cargarán en la ficha oficial.
              </p>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
