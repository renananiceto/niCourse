import Link from "next/link";
import { Button } from "@/components/ui/button";
import { BookOpen, MonitorPlay, ShieldCheck, Zap } from "lucide-react";

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-zinc-950 text-zinc-50 font-sans selection:bg-indigo-500/30">
      <header className="sticky top-0 z-50 w-full border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-xl supports-[backdrop-filter]:bg-zinc-950/60">
        <div className="container mx-auto px-3 sm:px-4 flex h-14 sm:h-16 items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-1.5 sm:gap-2 font-bold text-base sm:text-xl text-indigo-400 whitespace-nowrap shrink-0">
            <BookOpen className="h-5 w-5 sm:h-6 sm:w-6 shrink-0" />
            <span>LMS Platform</span>
          </Link>
          <nav className="flex items-center gap-2.5 sm:gap-4 shrink-0">
            <Link href="/login" className="text-xs sm:text-sm font-medium text-zinc-300 hover:text-white transition-colors whitespace-nowrap">
              Entrar
            </Link>
            <Link 
              href="/login" 
              className="inline-flex h-8 sm:h-9 items-center justify-center rounded-full bg-indigo-600 px-3.5 sm:px-6 text-xs sm:text-sm font-medium text-white shadow hover:bg-indigo-700 transition-colors whitespace-nowrap"
            >
              Começar Agora
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center">
        {/* Hero Section */}
        <section className="w-full py-16 sm:py-24 md:py-32 lg:py-48 flex items-center justify-center relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/20 via-zinc-950 to-zinc-950 -z-10"></div>
          
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-3xl sm:text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-white mb-5 sm:mb-6">
              Aprenda no seu <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">próprio ritmo</span>
            </h1>
            <p className="mt-3 sm:mt-4 text-base sm:text-lg md:text-xl text-zinc-400 max-w-3xl mx-auto mb-8 sm:mb-10 leading-relaxed">
              Plataforma completa de ensino a distância com vídeos interativos, acompanhamento de progresso e certificação automática.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center items-center max-w-xs sm:max-w-none mx-auto">
              <Link 
                href="/login" 
                className="w-full sm:w-auto inline-flex h-12 sm:h-14 items-center justify-center rounded-full bg-indigo-600 px-8 text-base sm:text-lg font-medium text-white shadow hover:bg-indigo-700 transition-colors"
              >
                Acessar Portal
              </Link>
              <Link 
                href="#features" 
                className="w-full sm:w-auto inline-flex h-12 sm:h-14 items-center justify-center rounded-full border border-zinc-700 bg-transparent px-8 text-base sm:text-lg font-medium text-zinc-300 shadow hover:bg-zinc-800 hover:text-white transition-colors"
              >
                Saiba mais
              </Link>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="w-full py-24 bg-zinc-900/50 border-y border-zinc-800">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Tudo o que você precisa</h2>
              <p className="text-zinc-400 max-w-2xl mx-auto">Experiência premium para alunos e ferramentas poderosas para administradores.</p>
            </div>
            
            <div className="grid md:grid-cols-3 gap-8">
              <div className="bg-zinc-900 p-8 rounded-2xl border border-zinc-800 hover:border-indigo-500/50 transition-colors">
                <MonitorPlay className="w-12 h-12 text-indigo-400 mb-6" />
                <h3 className="text-xl font-bold text-white mb-3">Vídeos em Alta Qualidade</h3>
                <p className="text-zinc-400 leading-relaxed">Assista às aulas de onde estiver com nosso player otimizado e seguro.</p>
              </div>
              
              <div className="bg-zinc-900 p-8 rounded-2xl border border-zinc-800 hover:border-cyan-500/50 transition-colors">
                <ShieldCheck className="w-12 h-12 text-cyan-400 mb-6" />
                <h3 className="text-xl font-bold text-white mb-3">Gestão Segura</h3>
                <p className="text-zinc-400 leading-relaxed">Controle total de acessos, validade de assinaturas e bloqueio de usuários com 1 clique.</p>
              </div>
              
              <div className="bg-zinc-900 p-8 rounded-2xl border border-zinc-800 hover:border-purple-500/50 transition-colors">
                <Zap className="w-12 h-12 text-purple-400 mb-6" />
                <h3 className="text-xl font-bold text-white mb-3">Quizzes Interativos</h3>
                <p className="text-zinc-400 leading-relaxed">Valide seu conhecimento ao final de cada módulo com testes dinâmicos.</p>
              </div>
            </div>
          </div>
        </section>
      </main>
      
      <footer className="w-full py-8 border-t border-zinc-800 bg-zinc-950 text-center">
        <p className="text-sm text-zinc-500">&copy; {new Date().getFullYear()} LMS Platform. Todos os direitos reservados.</p>
      </footer>
    </div>
  );
}
