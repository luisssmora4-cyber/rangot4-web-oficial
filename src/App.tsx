import { useEffect } from "react";
import { CartProvider } from "@/context/CartContext";
import { SiteNav } from "@/components/site/SiteNav";
import { CartDrawer } from "@/components/site/CartDrawer";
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

export default function App() {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
  }, []);

  return (
    <CartProvider>
      <SiteNav />
      <CartDrawer />
      <main>
        <Cover />
        <Signal />
        <About />
        <Projects />
        <Catalog />
        <Textures />
        <CleoOrder />
        <ClientsSphere />
      </main>
      <Footer />
      <CleoFloating />
      <ClubPopup />
    </CartProvider>
  );
}
