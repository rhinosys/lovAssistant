import Link from "next/link";
import { Bot, MessageSquare } from "lucide-react";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 sm:p-6 text-center">
      <div className="max-w-xl w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl">
        <div className="flex justify-center mb-6">
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-emerald-400">
            <Bot className="w-12 h-12" />
          </div>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-white mb-3">Assistant du LOV</h1>
        <p className="text-slate-300 mb-4 leading-relaxed">
          Une question sur une machine, un matériau ou la sécurité ? Posez-la avec vos mots : l&apos;assistant cherche la réponse dans la documentation du fablab.
        </p>
        <p className="text-sm text-slate-400 mb-8 leading-relaxed">
          Il peut se tromper : en cas de doute, demandez à un référent.
        </p>
        <Link
          href="/chat"
          className="inline-flex items-center justify-center gap-2 w-full py-3.5 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium transition-colors shadow-lg shadow-emerald-600/20"
        >
          <MessageSquare className="w-5 h-5" />
          Poser une question
        </Link>
      </div>
    </main>
  );
}
