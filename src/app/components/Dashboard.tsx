import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CalendarRange,
  Database,
  LogOut,
  MapPinned,
  Plus,
  Route,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { TravelForm } from './TravelForm';
import { TravelTable } from './TravelTable';
import { api } from '../lib/api';

interface DashboardProps {
  onLogout: () => void;
}

const Reports = lazy(() =>
  import('./Reports').then(module => ({ default: module.Reports })),
);

export interface Travel {
  id: string;
  data: string;
  paciente: string;
  horarioConsulta: string;
  localEspera: string;
  cidadeDestino: string;
  horarioSaida: string;
  motorista: string;
  veiculo: string;
  placa: string;
  kmPercorridos: number;
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Nao foi possivel carregar os dados.';
}

function ReportsTabLoading() {
  return (
    <div className="space-y-6">
      <div className="executive-surface p-6 sm:p-8">
        <div className="flex items-center gap-3 text-slate-700">
          <div className="h-3 w-3 rounded-full bg-sky-600 animate-pulse" />
          <span className="text-sm font-semibold">Carregando relatórios executivos...</span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="executive-stat-card p-6 animate-pulse">
            <div className="h-4 w-28 rounded-full bg-slate-200" />
            <div className="mt-5 h-9 w-20 rounded-full bg-slate-200" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function Dashboard({ onLogout }: DashboardProps) {
  const [travels, setTravels] = useState<Travel[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingTravel, setEditingTravel] = useState<Travel | null>(null);
  const [formHasChanges, setFormHasChanges] = useState(false);
  const [activeTab, setActiveTab] = useState<'lancamentos' | 'relatorios'>('lancamentos');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadTravels = async () => {
      try {
        const loadedTravels = await api.listTravels();

        if (!active) {
          return;
        }

        setTravels(loadedTravels);
        setError(null);
      } catch (loadError) {
        if (!active) {
          return;
        }

        setError(getErrorMessage(loadError));
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void loadTravels();

    return () => {
      active = false;
    };
  }, []);

  const summary = useMemo(() => {
    const totalKm = travels.reduce((sum, travel) => sum + travel.kmPercorridos, 0);
    const totalCities = new Set(travels.map(travel => travel.cidadeDestino)).size;
    const totalDrivers = new Set(travels.map(travel => travel.motorista)).size;
    const currentMonthKey = format(new Date(), 'yyyy-MM');
    const currentMonthTravels = travels.filter(travel => travel.data.startsWith(currentMonthKey)).length;
    const latestDate = travels.reduce<string | null>((latest, travel) => {
      if (!latest || travel.data > latest) {
        return travel.data;
      }

      return latest;
    }, null);

    return {
      totalKm,
      totalCities,
      totalDrivers,
      currentMonthTravels,
      latestDate,
    };
  }, [travels]);

  const handleAddTravel = async (travel: Omit<Travel, 'id'>) => {
    try {
      setIsSaving(true);
      const createdTravel = await api.createTravel(travel);
      setTravels(currentTravels => [createdTravel, ...currentTravels]);
      setError(null);
      setEditingTravel(null);
      setFormHasChanges(false);
      setShowForm(false);
    } catch (saveError) {
      const message = getErrorMessage(saveError);
      setError(message);
      throw new Error(message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateTravel = async (travel: Omit<Travel, 'id'>) => {
    if (!editingTravel) {
      return;
    }

    try {
      setIsSaving(true);
      const updatedTravel = await api.updateTravel(editingTravel.id, travel);
      setTravels(currentTravels =>
        currentTravels.map(currentTravel =>
          currentTravel.id === updatedTravel.id ? updatedTravel : currentTravel,
        ),
      );
      setError(null);
      setEditingTravel(null);
      setFormHasChanges(false);
      setShowForm(false);
    } catch (saveError) {
      const message = getErrorMessage(saveError);
      setError(message);
      throw new Error(message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteTravel = async (id: string) => {
    const travelToDelete = travels.find(travel => travel.id === id);
    const deleteMessage = travelToDelete
      ? `Tem certeza que deseja excluir o registro de ${travelToDelete.paciente} do dia ${travelToDelete.data}?`
      : 'Tem certeza que deseja excluir este registro?';

    if (!window.confirm(deleteMessage)) {
      return;
    }

    try {
      setDeletingId(id);
      await api.deleteTravel(id);
      setTravels(currentTravels => currentTravels.filter(travel => travel.id !== id));
      setError(null);
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    } finally {
      setDeletingId(null);
    }
  };

  const confirmDiscardFormChanges = () => {
    if (!formHasChanges) {
      return true;
    }

    return window.confirm('Deseja cancelar e descartar as alterações deste formulário?');
  };

  const handleStartCreate = () => {
    setError(null);

    if (showForm && !confirmDiscardFormChanges()) {
      return;
    }

    if (editingTravel) {
      setEditingTravel(null);
      setFormHasChanges(false);
      setShowForm(true);
      return;
    }

    setShowForm(current => {
      const nextValue = !current;

      if (!nextValue) {
        setFormHasChanges(false);
      }

      return nextValue;
    });
  };

  const handleStartEdit = (travel: Travel) => {
    if (showForm && editingTravel?.id !== travel.id && !confirmDiscardFormChanges()) {
      return;
    }

    setEditingTravel(travel);
    setShowForm(true);
    setFormHasChanges(false);
    setError(null);
  };

  const handleCancelForm = () => {
    if (!confirmDiscardFormChanges()) {
      return;
    }

    setEditingTravel(null);
    setFormHasChanges(false);
    setShowForm(false);
  };

  const heroStats = [
    {
      label: 'Registros ativos',
      value: travels.length,
      description: 'Lançamentos disponíveis na base',
      icon: Database,
    },
    {
      label: 'KM acumulado',
      value: `${summary.totalKm.toFixed(1)} km`,
      description: 'Distância consolidada do histórico',
      icon: Route,
    },
    {
      label: 'Cidades atendidas',
      value: summary.totalCities,
      description: 'Municípios com deslocamentos registrados',
      icon: MapPinned,
    },
    {
      label: 'Mês corrente',
      value: summary.currentMonthTravels,
      description: 'Viagens lançadas neste mês',
      icon: Activity,
    },
  ];

  return (
    <div className="px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="executive-hero">
          <div className="relative z-10 p-7 sm:p-9 lg:p-10">
            <div className="flex flex-col gap-8 xl:flex-row xl:items-start xl:justify-between">
              <div className="max-w-3xl space-y-5">
                <span className="executive-kicker">Central Operacional</span>

                <div className="space-y-3">
                  <h1 className="max-w-3xl text-4xl leading-[1.02] text-white sm:text-5xl">
                    Sistema de Transporte de Pacientes
                  </h1>
                  <p className="max-w-2xl text-base leading-7 text-slate-200/88 sm:text-lg">
                    Um painel mais contemporâneo para acompanhar lançamentos, supervisionar a
                    operação diária e preparar relatórios institucionais com mais clareza.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <div className="executive-pill text-white">
                    <Database className="h-4 w-4 text-sky-200" />
                    Base Neon conectada
                  </div>
                  <div className="executive-pill text-white">
                    <Activity className="h-4 w-4 text-emerald-200" />
                    Operação em tempo real
                  </div>
                  <div className="executive-pill text-white">
                    <CalendarRange className="h-4 w-4 text-amber-200" />
                    Relatórios por período
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 xl:min-w-[248px]">
                <div className="executive-stat-card-dark px-5 py-4 text-white">
                  <div className="text-xs font-bold uppercase tracking-[0.16em] text-slate-300">
                    Última referência
                  </div>
                    <div className="mt-2 text-lg font-semibold">
                      {summary.latestDate
                        ? format(parseISO(summary.latestDate), "dd 'de' MMMM", { locale: ptBR })
                        : 'Sem registros'}
                    </div>
                  <p className="mt-2 text-sm text-slate-300">
                    {summary.totalDrivers} motoristas com movimentação registrada.
                  </p>
                </div>

                <button
                  onClick={onLogout}
                  className="executive-button-dark w-full"
                >
                  <LogOut className="h-4 w-4" />
                  Sair do Painel
                </button>
              </div>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {heroStats.map((item) => {
                const Icon = item.icon;

                return (
                  <div key={item.label} className="executive-stat-card-dark px-5 py-5 text-white">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-bold uppercase tracking-[0.16em] text-slate-300">
                        {item.label}
                      </div>
                      <Icon className="h-5 w-5 text-slate-200" />
                    </div>
                    <div className="mt-4 text-3xl font-bold tracking-[-0.04em]">{item.value}</div>
                    <p className="mt-2 text-sm leading-6 text-slate-300">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </header>

        <section className="executive-surface px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <span className="executive-kicker-light">Modo de Trabalho</span>
              <h2 className="mt-3 text-2xl text-slate-950">Operação e inteligência da frota</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                Alterne entre a área operacional de lançamentos e a leitura executiva dos
                relatórios sem perder contexto.
              </p>
            </div>

            <div className="grid w-full max-w-3xl gap-3 sm:grid-cols-2">
              <button
                onClick={() => setActiveTab('lancamentos')}
                className={`rounded-[28px] border p-5 text-left transition ${
                  activeTab === 'lancamentos'
                    ? 'border-slate-950 bg-slate-950 text-white shadow-[0_24px_52px_rgba(15,23,42,0.22)]'
                    : 'border-slate-200/80 bg-white/90 text-slate-700 shadow-[0_14px_34px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                        activeTab === 'lancamentos'
                          ? 'bg-white/12 text-white'
                          : 'bg-sky-50 text-sky-800'
                      }`}
                    >
                      <Database className="h-5 w-5" />
                    </div>
                    <div>
                      <div
                        className={`text-[0.68rem] font-bold uppercase tracking-[0.16em] ${
                          activeTab === 'lancamentos' ? 'text-slate-300' : 'text-slate-400'
                        }`}
                      >
                        Módulo Operacional
                      </div>
                      <div className="mt-1 text-lg font-semibold">Lançamentos</div>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-[0.68rem] font-bold uppercase tracking-[0.16em] ${
                      activeTab === 'lancamentos'
                        ? 'bg-white/12 text-white'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {activeTab === 'lancamentos' ? 'Ativo' : 'Abrir'}
                  </span>
                </div>

                <p
                  className={`mt-4 text-sm leading-6 ${
                    activeTab === 'lancamentos' ? 'text-slate-200' : 'text-slate-500'
                  }`}
                >
                  Cadastre, edite e acompanhe os registros da operação com acesso rápido ao
                  formulário e à base histórica.
                </p>

                <div
                  className={`mt-4 inline-flex rounded-full px-3 py-1 text-sm font-semibold ${
                    activeTab === 'lancamentos'
                      ? 'bg-white/12 text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {travels.length} {travels.length === 1 ? 'registro disponível' : 'registros disponíveis'}
                </div>
              </button>

              <button
                onClick={() => setActiveTab('relatorios')}
                className={`rounded-[28px] border p-5 text-left transition ${
                  activeTab === 'relatorios'
                    ? 'border-slate-950 bg-slate-950 text-white shadow-[0_24px_52px_rgba(15,23,42,0.22)]'
                    : 'border-slate-200/80 bg-white/90 text-slate-700 shadow-[0_14px_34px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                        activeTab === 'relatorios'
                          ? 'bg-white/12 text-white'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      <CalendarRange className="h-5 w-5" />
                    </div>
                    <div>
                      <div
                        className={`text-[0.68rem] font-bold uppercase tracking-[0.16em] ${
                          activeTab === 'relatorios' ? 'text-slate-300' : 'text-slate-400'
                        }`}
                      >
                        Módulo Gerencial
                      </div>
                      <div className="mt-1 text-lg font-semibold">Relatórios</div>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-[0.68rem] font-bold uppercase tracking-[0.16em] ${
                      activeTab === 'relatorios'
                        ? 'bg-white/12 text-white'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {activeTab === 'relatorios' ? 'Ativo' : 'Abrir'}
                  </span>
                </div>

                <p
                  className={`mt-4 text-sm leading-6 ${
                    activeTab === 'relatorios' ? 'text-slate-200' : 'text-slate-500'
                  }`}
                >
                  Analise período, gráficos, consolidação por município e exportação em PDF com
                  uma leitura mais executiva.
                </p>

                <div
                  className={`mt-4 inline-flex rounded-full px-3 py-1 text-sm font-semibold ${
                    activeTab === 'relatorios'
                      ? 'bg-white/12 text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  filtros + gráficos + PDF
                </div>
              </button>
            </div>
          </div>
        </section>

        {error && (
          <div className="executive-surface border border-red-200/80 bg-red-50/90 px-5 py-4 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {activeTab === 'lancamentos' ? (
          <section className="space-y-6">
            <div className="executive-surface px-6 py-6 sm:px-8">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <span className="executive-kicker-light">Registro Operacional</span>
                  <h2 className="mt-3 text-2xl text-slate-950">
                    {editingTravel ? 'Edição de lançamento' : 'Base de lançamentos'}
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                    Cadastre, revise e mantenha o histórico das viagens com um fluxo mais limpo
                    para a equipe administrativa.
                  </p>
                </div>

                <button
                  onClick={handleStartCreate}
                  className="executive-button-primary"
                >
                  <Plus className="h-4 w-4" />
                  {editingTravel ? 'Novo Lançamento' : showForm ? 'Fechar Formulário' : 'Novo Lançamento'}
                </button>
              </div>
            </div>

            {showForm && (
              <TravelForm
                onSubmit={editingTravel ? handleUpdateTravel : handleAddTravel}
                onCancel={handleCancelForm}
                isSubmitting={isSaving}
                initialValues={editingTravel}
                onDirtyChange={setFormHasChanges}
              />
            )}

            {isLoading ? (
              <div className="executive-empty-state p-12 text-center text-slate-500">
                Carregando lançamentos da operação...
              </div>
            ) : (
              <TravelTable
                travels={travels}
                onEdit={handleStartEdit}
                onDelete={handleDeleteTravel}
                deletingId={deletingId}
                disabled={isSaving}
              />
            )}
          </section>
        ) : (
          <Suspense fallback={<ReportsTabLoading />}>
            <Reports travels={travels} />
          </Suspense>
        )}
      </div>
    </div>
  );
}
