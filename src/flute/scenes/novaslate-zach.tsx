import { Surface, useSceneTime } from "@webprodigies/flute";
import { Database, Sparkles, CheckCircle2 } from "lucide-react";

export default function NovaSlateZachScene() {
  const timeMs = useSceneTime();
  const timeSec = timeMs / 1000;
  const isBeatDrop = timeSec >= 15.0;

  return (
    <div className="relative w-full h-full flex items-center justify-center select-none font-sans text-white bg-black">
      {/* Central Hero: Ingestion Matrix Surface */}
      <Surface id="archive-shelf">
        <div className={`relative w-[780px] h-[1160px] rounded-[48px] p-8 bg-gradient-to-br from-zinc-900/95 via-black/95 to-zinc-950/95 border-2 transition-all duration-300 shadow-[0_0_100px_rgba(0,0,0,0.95)] flex flex-col justify-between overflow-hidden ${
          isBeatDrop ? "border-purple-500 shadow-[0_0_80px_#a855f7]" : "border-zinc-800"
        }`}>
          
          {/* Top Edge Status */}
          <div className="flex items-center justify-between border-b border-zinc-800/80 pb-4">
            <div className="flex items-center gap-3">
              <span className={`w-3 h-3 rounded-full ${isBeatDrop ? "bg-purple-400 animate-ping" : "bg-purple-500"}`} />
              <span className="text-sm font-mono font-black text-purple-400 uppercase tracking-widest">
                NOVASLATE // INGESTION MATRIX
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono px-3 py-1 rounded-full bg-purple-950/80 border border-purple-500/40 text-purple-300 font-bold">
                CLASS 1–12 LIVE
              </span>
            </div>
          </div>

          {/* Hero Punchline */}
          <div className="my-auto space-y-6">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/60 border border-purple-500/40 text-xs font-mono text-purple-300">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <span>OFFLINE SOVEREIGN KNOWLEDGE</span>
              </div>
              <h1 className="text-5xl font-black text-white uppercase tracking-tight leading-tight">
                INDEXING EVERY <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400">
                  CURRICULUM ARCHIVE
                </span>
              </h1>
              <p className="text-sm font-mono text-zinc-400 max-w-lg mx-auto">
                No overpriced textbooks. No cloud tethering. 100% offline access.
              </p>
            </div>

            {/* 6 Subject Ingestion Tiles */}
            <div className="grid grid-cols-2 gap-3.5 pt-2">
              {[
                { grade: "Class 10", subject: "Mathematics", icon: "📐", files: "14 Chapters", color: "border-cyan-500/40 text-cyan-400" },
                { grade: "Class 11", subject: "Physics", icon: "⚡", files: "15 Chapters", color: "border-purple-500/40 text-purple-400" },
                { grade: "Class 12", subject: "Chemistry", icon: "🧪", files: "16 Chapters", color: "border-emerald-500/40 text-emerald-400" },
                { grade: "Class 10", subject: "Science", icon: "🔬", files: "16 Chapters", color: "border-pink-500/40 text-pink-400" },
                { grade: "Class 11", subject: "Biology", icon: "🧬", files: "22 Chapters", color: "border-amber-500/40 text-amber-400" },
                { grade: "Class 12", subject: "Computer Science", icon: "💻", files: "13 Chapters", color: "border-sky-500/40 text-sky-400" },
              ].map((b, i) => (
                <div
                  key={i}
                  className="p-4 rounded-3xl bg-zinc-900/80 border border-zinc-800 flex flex-col justify-between space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-2xl">{b.icon}</span>
                    <span className={`text-[11px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-zinc-950 border ${b.color}`}>
                      {b.grade}
                    </span>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">{b.subject}</div>
                    <div className="text-xs text-zinc-400 font-mono mt-0.5">{b.files} • Watermark Free</div>
                  </div>
                  <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                    <div className={`h-full w-full ${i % 2 === 0 ? "bg-purple-500" : "bg-cyan-400"}`} />
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Architecture Callout */}
            <div className="p-4 rounded-3xl bg-zinc-900/60 border border-zinc-800/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-950 border border-purple-500/40 flex items-center justify-center text-purple-400 font-bold">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white uppercase font-mono">AUTOMATED PIPELINE</div>
                  <div className="text-[11px] text-zinc-400 font-mono">PyMuPDF Scraper + 70% Opt Lossless Compression</div>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-500/30 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>VERIFIED</span>
              </span>
            </div>
          </div>

          {/* Footer Info */}
          <div className="flex items-center justify-between pt-4 border-t border-zinc-900 text-xs font-mono text-zinc-500">
            <span>Creator: Reyansh Niranjan</span>
            <span className="text-purple-400 font-bold">ATLAS OFFLINE HARDWARE</span>
          </div>
        </div>
      </Surface>
    </div>
  );
}
