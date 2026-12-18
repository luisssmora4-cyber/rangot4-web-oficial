import { useEffect } from "react";
import { CartProvider, useCart } from "@/context/CartContext";
import { SiteNav } from "@/components/site/SiteNav";
import { CartDrawer } from "@/components/site/CartDrawer";
import { TextureAccessBar } from "@/components/site/TextureAccessBar";
import { Cover } from "@/components/sections/Cover";
import { Signal } from "@/components/sections/Signal";
import { About } from "@/components/sections/About";
import { Projects } from "@/components/sections/Projects";
import { Catalog } from "@/components/sections/Catalog";
import { Textures } from "@/components/sections/Textures";
import { CleoOrder } from "@/components/sections/CleoOrder";
import { ClientsSphere } from "@/components/sections/ClientsSphere";
import { Footer } from "@/components/sections/Footer";
import { CleoFloating } from "@/components/site/CleoFloating";
import { ClubPopup } from "@/components/site/ClubPopup";
import { ArrowUpRight, ShoppingCart } from "lucide-react";
import { TEXTURES_PAGE_PATH } from "@/data/site";

function TexturePageHeader() {
  const { totalQty, setCartOpen } = useCart();
  return (
    <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-white/10 bg-black/65 px-4 py-3 text-white backdrop-blur-xl sm:px-8">
      <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm font-bold tracking-[0.16em]">
        <span className="grid size-8 place-items-center rounded-full border border-[#c5ff33]/50 text-[10px] text-[#c5ff33]">R4</span>
        RANGOT4 <span className="hidden font-medium tracking-normal text-white/45 sm:inline">· TEXTURAS EXCLUSIVAS</span>
      </a>
      <div className="flex items-center gap-2">
        <a href="/" target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 px-3 text-xs text-white/75 transition hover:border-white/35 hover:text-white">
          Ir a la web <ArrowUpRight className="size-3.5" />
        </a>
        <button type="button" onClick={() => setCartOpen(true)} aria-label={`Abrir carrito, ${totalQty} productos`} className="relative grid size-9 place-items-center rounded-full border border-[#c5ff33]/35 text-[#c5ff33] transition hover:bg-[#c5ff33]/10">
          <ShoppingCart className="size-4" />
          {totalQty > 0 && <span className="absolute -right-1 -top-1 grid min-h-4 min-w-4 place-items-center rounded-full bg-[#c5ff33] px-1 text-[9px] font-bold text-black">{totalQty}</span>}
        </button>
      </div>
    </header>
  );
}

export default function App() {
  const isTexturesPage = window.location.pathname.replace(/\/+$/, "") === TEXTURES_PAGE_PATH;

  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
  }, []);

  return (
    <CartProvider>
      {isTexturesPage ? (
        <>
          <TexturePageHeader />
          <CartDrawer />
          <main className="pt-14"><Textures /></main>
          <CleoFloating />
        </>
      ) : (
        <>
          <SiteNav />
          <CartDrawer />
          <main>
            <Cover />
            <Signal />
            <About />
            <Projects />
            <Catalog />
            <CleoOrder />
            <ClientsSphere />
          </main>
          <Footer />
          <TextureAccessBar />
          <CleoFloating aboveTextureBar />
          <ClubPopup />
        </>
      )}
    </CartProvider>
  );
}
