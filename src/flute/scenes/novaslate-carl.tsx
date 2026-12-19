import { Surface, useSceneTime } from "@webprodigies/flute";
import { Sparkles } from "lucide-react";

export default function NovaSlateCarlScene() {
  const timeMs = useSceneTime();
  const timeSec = timeMs / 1000;
  const isDrop = timeSec >= 11.45;

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center select-none font-sans text-white bg-black">
      {/* 3D NovaSlate Hardware Monolith (Hero Subject) */}
      <Surface id="slate-hardware">
        <div className="relative w-[740px] h-[1140px] rounded-[52px] p-4 bg-gradient-to-tr from-zinc-900 via-black to-zinc-900 border-[3px] border-zinc-700/80 shadow-[0_0_80px_rgba(0,0,0,0.9)] flex flex-col justify-between overflow-hidden">
          
          {/* Cybernetic Edge Glyph Lighting (Reactive to Beat Drop) */}
          <div
            className={`absolute inset-2 rounded-[46px] border-2 transition-all duration-300 pointer-events-none ${
              isDrop
                ? "border-cyan-400 shadow-[0_0_60px_#00f0ff,inset_0_0_30px_#00f0ff] opacity-100"
                : "border-white/20 opacity-30"
            }`}
          />

          {/* Magnetic Stylus (Nova Pen) Docked on Chassis */}
          <div className="absolute -right-3 top-28 w-5 h-72 rounded-full bg-gradient-to-b from-zinc-700 via-zinc-200 to-zinc-800 border border-white/40 shadow-2xl flex flex-col items-center justify-between py-4">
            <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_10px_#00f0ff]" />
            <div className="text-[9px] font-mono tracking-widest text-zinc-900 font-extrabold uppercase rotate-90 whitespace-nowrap">
              0.8MS ULTRA PEN
            </div>
            <div className="w-2.5 h-4 rounded-b-full bg-zinc-950" />
          </div>

          {/* Inner 120Hz Ultra OLED Display */}
          <div className="relative w-full h-full rounded-[38px] bg-[#050508] border border-zinc-800 flex flex-col justify-between p-7 overflow-hidden">
            
            {/* Status Header */}
            <div className="flex items-center justify-between text-xs font-mono text-zinc-400 border-b border-zinc-800/80 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]" />
                <span className="text-white font-bold tracking-wider text-sm">NOVASLATE PRO</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-cyan-950/80 text-cyan-300 border border-cyan-500/40 font-bold">
                  3.8MM TITANIUM
                </span>
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-zinc-900 text-zinc-300 border border-zinc-700">
                  ZURICH LAB 01
                </span>
              </div>
            </div>

            {/* Main Curriculum Ingestion Hero */}
            <div className="my-auto space-y-6">
              <div className="text-center space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/60 border border-purple-500/40 text-[11px] font-mono text-purple-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AUTOMATED CURRICULUM ARCHIVE</span>
                </div>
                <h1 className="text-5xl font-black text-white uppercase tracking-tight leading-none">
                  STEAL YOUR <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-indigo-400">CUSTOMERS</span>
                </h1>
                <p className="text-sm font-mono text-zinc-400">
                  One bored iPad user at a time.
                </p>
              </div>

              {/* Real Textbook Ingestion Grid (Class 1-12) */}
              <div className="grid grid-cols-2 gap-3.5 pt-2">
                <div className="p-4 rounded-3xl bg-zinc-900/80 border border-zinc-800 flex flex-col justify-between space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl">📐</span>
                    <span className="text-[10px] font-mono text-cyan-400 font-bold uppercase">CLASS 10</span>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">Mathematics</div>
                    <div className="text-xs text-zinc-400 font-mono mt-0.5">14 Chapters • Watermark Free</div>
                  </div>
                  <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-cyan-400 h-full w-full" />
                  </div>
                </div>

                <div className="p-4 rounded-3xl bg-zinc-900/80 border border-zinc-800 flex flex-col justify-between space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl">⚡</span>
                    <span className="text-[10px] font-mono text-cyan-400 font-bold uppercase">CLASS 12</span>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">Physics</div>
                    <div className="text-xs text-zinc-400 font-mono mt-0.5">15 Chapters • Zero Bandwidth</div>
                  </div>
                  <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-purple-400 h-full w-full" />
                  </div>
                </div>
              </div>

              {/* Hardware Spec Callout */}
              <div className="p-4 rounded-3xl bg-gradient-to-r from-zinc-900/90 to-zinc-950 border border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-cyan-950 border border-cyan-500/40 flex items-center justify-center text-cyan-400 font-bold text-lg">
                    A
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white uppercase font-mono">ATLAS ESP32 COMPANION</div>
                    <div className="text-[11px] text-zinc-400 font-mono">MicroSD Offline Reader Pitted Against iPad</div>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2.5 py-1 rounded-full border border-emerald-500/30">
                  LIVE
                </span>
              </div>
            </div>

            {/* Bottom Monolith Footer */}
            <div className="pt-3 border-t border-zinc-900 flex items-center justify-between text-xs font-mono text-zinc-500">
              <span>Creator: Reyansh Niranjan</span>
              <span className="text-cyan-400 font-bold">120Hz IAS3 ENGINE</span>
            </div>
          </div>
        </div>
      </Surface>
    </div>
  );
}
