import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, MessageCircle, X } from "lucide-react";
import { cleoReply } from "@/components/sections/CleoOrder";
import { waLink } from "@/data/site";

type ChatMessage = { role: "assistant" | "user"; text: string };

function currentSection() {
  const sections = Array.from(document.querySelectorAll<HTMLElement>("main section[id]"));
  const marker = window.innerHeight * 0.42;
  const section = sections.find((item) => {
    const rect = item.getBoundingClientRect();
    return rect.top <= marker && rect.bottom > marker;
  });
  if (!section) return { id: "home", title: "Portada" };
  return {
    id: section.id,
    title: section.querySelector("h2")?.textContent?.replace(/\s+/g, " ").trim() || section.getAttribute("aria-label") || "RangoT4",
  };
}

export function CleoFloating() {
  const [open, setOpen] = useState(false);
  const [context, setContext] = useState({ id: "home", title: "Portada" });
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", text: "Hola, soy C.L.E.O. Cuéntame con tus palabras qué estás buscando y te acompaño por el sitio." },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setContext((previous) => {
        const next = currentSection();
        return previous.id === next.id ? previous : next;
      });
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, busy]);

  const send = async (event?: FormEvent) => {
    event?.preventDefault();
    const message = input.trim();
    if (!message || busy) return;
    const nextMessages = [...messages, { role: "user" as const, text: message }];
    setMessages(nextMessages);
    setInput("");
    setBusy(true);
    try {
      const response = await fetch("/api/cleo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, context: context.title, history: messages.slice(-8) }),
      });
      if (!response.ok) throw new Error("CLEO_API_NOT_READY");
      const payload = (await response.json()) as { reply?: string };
      if (!payload.reply?.trim()) throw new Error("CLEO_EMPTY_REPLY");
      setMessages((items) => [...items, { role: "assistant", text: payload.reply!.trim() }]);
    } catch {
      const answer = cleoReply(message).text.replace(/\*\*/g, "");
      setMessages((items) => [
        ...items,
        {
          role: "assistant",
          text: `${answer}\n\nTe estoy mostrando ${context.title}. Si quieres, Juan también puede orientarte por WhatsApp.`,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send();
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-[80] flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="flex h-[min(70svh,560px)] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-[24px] border border-[#c5ff33]/40 bg-[#080908]/96 text-white shadow-[0_24px_90px_rgba(0,0,0,0.65)] backdrop-blur-xl"
            aria-label="Conversación con C.L.E.O."
          >
            <header className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
              <div>
                <h2 className="text-sm font-bold tracking-[0.18em] text-[#c5ff33]">C.L.E.O.</h2>
                <p className="mt-0.5 max-w-[290px] truncate text-[10px] text-white/50">Ahora estás viendo: {context.title}</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar C.L.E.O." className="grid size-9 place-items-center rounded-full border border-white/15 text-white/65 transition hover:border-[#c5ff33] hover:text-[#c5ff33]"><X className="size-4" /></button>
            </header>

            <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {messages.map((item, index) => (
                <div key={`${index}-${item.role}`} className={`flex ${item.role === "user" ? "justify-end" : "justify-start"}`}>
                  <p className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed ${item.role === "user" ? "rounded-br-sm bg-[#c5ff33] text-black" : "rounded-bl-sm border border-white/10 bg-white/[0.06] text-white/85"}`}>
                    {item.text}
                  </p>
                </div>
              ))}
              {busy && <p className="text-xs text-[#c5ff33]">C.L.E.O. está pensando…</p>}
            </div>

            <a href={waLink(`Hola Juan, estoy en ${context.title} del sitio RangoT4 y necesito orientación.`)} target="_blank" rel="noreferrer" className="mx-4 mb-2 inline-flex items-center gap-1.5 self-start text-[10px] font-medium text-white/55 transition hover:text-[#c5ff33]">
              <MessageCircle className="size-3" /> Hablar con Juan por WhatsApp
            </a>
            <p className="mx-4 mb-1 text-[9px] leading-relaxed text-white/35">Al enviar, tu pregunta se procesa con OpenAI si la integración está activa. No incluyas datos sensibles.</p>
            <form onSubmit={send} className="m-3 flex items-end gap-2 rounded-2xl border border-white/15 bg-white/[0.05] p-2 focus-within:border-[#c5ff33]/70">
              <textarea
                rows={1}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Escribe tu pregunta…"
                aria-label="Escribe tu pregunta a C.L.E.O."
                className="max-h-24 min-h-9 min-w-0 flex-1 resize-none bg-transparent px-2 py-2 text-xs text-white outline-none placeholder:text-white/35"
              />
              <button type="submit" disabled={busy || !input.trim()} aria-label="Enviar mensaje" className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#c5ff33] text-black transition hover:bg-[#b2f52b] disabled:opacity-40"><ArrowUp className="size-4" /></button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? "Cerrar C.L.E.O." : "Abrir C.L.E.O."}
        className="group inline-flex h-12 items-center gap-2 rounded-full border border-[#c5ff33]/55 bg-black/90 px-4 text-xs font-bold tracking-[0.12em] text-[#c5ff33] shadow-[0_8px_32px_rgba(0,0,0,0.48)] backdrop-blur transition duration-200 hover:border-[#c5ff33] hover:bg-[#c5ff33] hover:text-black active:scale-95"
      >
        {open ? <X className="size-4" /> : <MessageCircle className="size-4" />}
        <span>C.L.E.O.</span>
      </button>
    </div>
  );
}
