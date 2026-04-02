import { useState } from 'react';
import { BarChart3, LogIn, Route, ShieldCheck } from 'lucide-react';

interface LoginProps {
  onLogin: () => void;
}

const VALID_USERNAME = 'vito';
const VALID_PASSWORD = 'lindao';

export function Login({ onLogin }: LoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (username.trim().toLowerCase() === VALID_USERNAME && password.trim() === VALID_PASSWORD) {
      setError('');
      onLogin();
    } else {
      setError('Usuário ou senha incorretos');
    }
  };

  return (
    <div className="flex min-h-screen items-center px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto grid w-full max-w-6xl gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="executive-hero">
          <div className="relative z-10 flex h-full flex-col justify-between gap-10 p-8 sm:p-10 lg:p-12">
            <div className="space-y-6">
              <span className="executive-kicker">Painel Institucional</span>
              <div className="space-y-4">
                <h1 className="max-w-3xl text-4xl leading-[1.02] text-white sm:text-5xl">
                  Gestão executiva do transporte municipal de pacientes
                </h1>
                <p className="max-w-2xl text-base leading-7 text-slate-200/90 sm:text-lg">
                  Um ambiente mais claro para acompanhar deslocamentos, consolidar indicadores
                  e manter a operação com ritmo administrativo.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="executive-stat-card-dark p-5 text-white">
                <Route className="mb-4 h-6 w-6 text-sky-200" />
                <div className="text-sm font-semibold text-slate-100">Operação diária</div>
                <p className="mt-2 text-sm leading-6 text-slate-300">
                  Controle direto das viagens, motoristas e destino dos atendimentos.
                </p>
              </div>
              <div className="executive-stat-card-dark p-5 text-white">
                <BarChart3 className="mb-4 h-6 w-6 text-amber-200" />
                <div className="text-sm font-semibold text-slate-100">Leitura gerencial</div>
                <p className="mt-2 text-sm leading-6 text-slate-300">
                  Relatórios com recorte temporal e exportação em PDF para apoio executivo.
                </p>
              </div>
              <div className="executive-stat-card-dark p-5 text-white">
                <ShieldCheck className="mb-4 h-6 w-6 text-emerald-200" />
                <div className="text-sm font-semibold text-slate-100">Base centralizada</div>
                <p className="mt-2 text-sm leading-6 text-slate-300">
                  Dados conectados ao banco para manter histórico consistente da operação.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="executive-surface-strong lg:mt-10">
          <div className="p-8 sm:p-10">
            <div className="mb-8 space-y-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-[0_18px_40px_rgba(15,23,42,0.18)]">
                <LogIn className="h-7 w-7" />
              </div>
              <div>
                <span className="executive-kicker-light">Acesso Seguro</span>
                <h2 className="mt-4 text-3xl text-slate-950">Entrar no painel</h2>
                <p className="mt-3 max-w-md text-sm leading-6 text-slate-500">
                  Use suas credenciais para acessar o centro operacional e acompanhar os
                  registros da frota de transporte de pacientes.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="username" className="executive-label">
                  Usuário
                </label>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (error) {
                      setError('');
                    }
                  }}
                  className="executive-input"
                  placeholder="Digite seu usuário"
                />
              </div>

              <div>
                <label htmlFor="password" className="executive-label">
                  Senha
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) {
                      setError('');
                    }
                  }}
                  className="executive-input"
                  placeholder="Digite sua senha"
                />
              </div>

              {error && (
                <div className="rounded-2xl border border-red-200 bg-red-50/90 px-4 py-3 text-sm font-medium text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="executive-button-primary w-full"
              >
                <LogIn className="h-4 w-4" />
                Entrar
              </button>
            </form>

            <div className="mt-8 rounded-[24px] border border-slate-200/80 bg-slate-50/80 px-5 py-4 text-sm text-slate-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
              Área interna para equipe autorizada da Prefeitura Municipal.
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
