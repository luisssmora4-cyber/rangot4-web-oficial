import { useEffect } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { Cover } from "@/components/sections/Cover";
import { Signal } from "@/components/sections/Signal";
import { About } from "@/components/sections/About";
import { Projects } from "@/components/sections/Projects";
import { Footer } from "@/components/sections/Footer";

export default function App() {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
  }, []);

  return (
    <>
      <SiteNav />
      <main>
        <Cover />
        <Signal />
        <About />
        <Projects />
      </main>
      <Footer />
    </>
  );
}
