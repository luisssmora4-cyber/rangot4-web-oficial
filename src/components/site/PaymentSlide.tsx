import { useRef, useState } from "react";
import { ArrowRight } from "lucide-react";

export function PaymentSlide({onComplete}:{onComplete:()=>void}) {
  const track=useRef<HTMLDivElement>(null);
  const drag=useRef<{x:number; width:number}|null>(null);
  const [progress,setProgress]=useState(0);
  const [finishing,setFinishing]=useState(false);
  const finish=()=>{
    setFinishing(true);setProgress(1);
    window.setTimeout(onComplete,320);
  };
  return <div className="mt-5 flex justify-center">
    <div ref={track} className="relative h-16 w-full max-w-[300px] overflow-hidden rounded-full border-2 border-[#c5ff33]/65 bg-white/5 shadow-[0_0_18px_rgba(197,255,51,0.12)]">
      <div className="pointer-events-none absolute inset-0 grid place-items-center pl-9 text-xs font-bold text-white/80">Desliza para continuar</div>
      <div role="slider" tabIndex={0} aria-label="Desliza para continuar al comprobante" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress*100)}
        onKeyDown={e=>{if(["ArrowRight","End","Enter"," "].includes(e.key)){e.preventDefault();if(!finishing)finish();}}}
        onPointerDown={e=>{if(finishing)return;const width=(track.current?.clientWidth??300)-60;drag.current={x:e.clientX,width};e.currentTarget.setPointerCapture(e.pointerId);}}
        onPointerMove={e=>{if(!drag.current)return;const p=Math.max(0,Math.min(1,(e.clientX-drag.current.x)/Math.max(1,drag.current.width)));setProgress(p);if(p>=0.25){drag.current=null;finish();}}}
        onPointerUp={()=>{if(drag.current){drag.current=null;setProgress(0);}}}
        onPointerCancel={()=>{drag.current=null;setProgress(0);}}
        className={`absolute left-1 top-1 grid size-[54px] touch-none cursor-grab place-items-center rounded-full bg-[#c5ff33] text-black shadow-lg outline-offset-[-3px] ${finishing?"transition-[left] duration-300 ease-out":""}`}
        style={{left:`calc(4px + (100% - 62px) * ${progress})`}}>
        <ArrowRight className="size-7" strokeWidth={3}/>
      </div>
    </div>
  </div>;
}
