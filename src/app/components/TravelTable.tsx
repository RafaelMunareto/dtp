import { useMemo, useState, type ChangeEvent } from 'react';
import type { Travel } from './Dashboard';
import { FileText, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { exportTravelsPdfReport } from '../lib/travel-report';

interface TravelTableProps {
  travels: Travel[];
  onEdit: (travel: Travel) => void;
  onDelete: (id: string) => void;
  deletingId?: string | null;
  disabled?: boolean;
}

type TableFilters = {
  data: string;
  paciente: string;
  horarioConsulta: string;
  localEspera: string;
  cidadeDestino: string;
  horarioSaida: string;
  motorista: string;
  veiculo: string;
  placa: string;
  kmPercorridos: string;
};

const emptyFilters: TableFilters = {
  data: '',
  paciente: '',
  horarioConsulta: '',
  localEspera: '',
  cidadeDestino: '',
  horarioSaida: '',
  motorista: '',
  veiculo: '',
  placa: '',
  kmPercorridos: '',
};

const filterLabels: Record<keyof TableFilters, string> = {
  data: 'Data',
  paciente: 'Paciente',
  horarioConsulta: 'Horário consulta',
  localEspera: 'Local espera',
  cidadeDestino: 'Cidade destino',
  horarioSaida: 'Horário saída',
  motorista: 'Motorista',
  veiculo: 'Veículo',
  placa: 'Placa',
  kmPercorridos: 'KM',
};

function normalizeText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .trim();
}

function normalizeNumericText(value: string) {
  return value.replace(/[.,\s]/g, '');
}

function matchesText(value: string, filterValue: string) {
  if (!filterValue.trim()) {
    return true;
  }

  return normalizeText(value).includes(normalizeText(filterValue));
}

function matchesKm(value: number, filterValue: string) {
  if (!filterValue.trim()) {
    return true;
  }

  return normalizeNumericText(value.toFixed(1)).includes(normalizeNumericText(filterValue));
}

function formatFilterValue(field: keyof TableFilters, value: string) {
  if (field === 'data') {
    return format(parseISO(value), 'dd/MM/yyyy', { locale: ptBR });
  }

  if (field === 'kmPercorridos') {
    return `${value} km`;
  }

  return value;
}

export function TravelTable({
  travels,
  onEdit,
  onDelete,
  deletingId = null,
  disabled = false,
}: TravelTableProps) {
  const [filters, setFilters] = useState<TableFilters>(emptyFilters);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const filteredTravels = useMemo(() => {
    return travels.filter(travel => {
      if (filters.data && travel.data !== filters.data) {
        return false;
      }

      if (filters.horarioConsulta && !travel.horarioConsulta.startsWith(filters.horarioConsulta)) {
        return false;
      }

      if (filters.horarioSaida && !travel.horarioSaida.startsWith(filters.horarioSaida)) {
        return false;
      }

      return (
        matchesText(travel.paciente, filters.paciente) &&
        matchesText(travel.localEspera, filters.localEspera) &&
        matchesText(travel.cidadeDestino, filters.cidadeDestino) &&
        matchesText(travel.motorista, filters.motorista) &&
        matchesText(travel.veiculo, filters.veiculo) &&
        matchesText(travel.placa, filters.placa) &&
        matchesKm(travel.kmPercorridos, filters.kmPercorridos)
      );
    });
  }, [filters, travels]);

  const activeFilters = useMemo(() => {
    return Object.entries(filters).filter(([, value]) => value.trim().length > 0);
  }, [filters]);

  const activeFilterCount = activeFilters.length;
  const recordsLabel = travels.length === 1 ? 'registro' : 'registros';
  const counterLabel =
    filteredTravels.length === travels.length
      ? `${filteredTravels.length} ${filteredTravels.length === 1 ? 'registro' : 'registros'}`
      : `${filteredTravels.length} de ${travels.length} ${recordsLabel}`;
  const filterSummary =
    activeFilters.length > 0
      ? activeFilters
          .map(([field, value]) => {
            const typedField = field as keyof TableFilters;
            return `${filterLabels[typedField]}: ${formatFilterValue(typedField, value)}`;
          })
          .join(' • ')
      : 'Sem filtros aplicados';

  const handleFilterChange = (field: keyof TableFilters) => (event: ChangeEvent<HTMLInputElement>) => {
    setFilters(currentFilters => ({
      ...currentFilters,
      [field]: event.target.value,
    }));
  };

  const handleClearFilters = () => {
    setFilters({ ...emptyFilters });
  };

  const handleGenerateReport = async () => {
    try {
      setIsExportingPdf(true);
      await exportTravelsPdfReport({
        travels: filteredTravels,
        contextLabel: 'Filtros',
        contextValue: filterSummary,
        title: 'Relatório da Base Operacional',
        subtitle:
          activeFilterCount > 0
            ? 'Lançamentos filtrados da tabela principal'
            : 'Lançamentos completos da tabela principal',
        fileNamePrefix: 'relatorio-base-operacional',
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div className="executive-surface executive-surface-static executive-lazy-section overflow-hidden">
      <div className="border-b border-slate-200/80 px-5 py-4">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <span className="executive-kicker-light">Base Operacional</span>
            <h3 className="mt-2 text-xl text-slate-950">Lançamentos registrados</h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Revise rapidamente os registros, filtre cada coluna e gere um relatório com o mesmo recorte.
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 xl:items-end">
            <div className="rounded-full border border-slate-200/80 bg-white px-4 py-2 text-sm font-semibold text-slate-600">
              {counterLabel}
            </div>
            {activeFilterCount > 0 && (
              <span className="text-[0.7rem] font-bold uppercase tracking-[0.16em] text-slate-500">
                {activeFilterCount} {activeFilterCount === 1 ? 'filtro ativo' : 'filtros ativos'}
              </span>
            )}
          </div>
        </div>

        {travels.length > 0 && (
          <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 sm:p-4">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
              <div>
                <label htmlFor="filter-data" className="executive-label">
                  Data
                </label>
                <input
                  id="filter-data"
                  type="date"
                  value={filters.data}
                  onChange={handleFilterChange('data')}
                  disabled={disabled}
                  className="executive-input text-sm"
                />
              </div>

              <div>
                <label htmlFor="filter-paciente" className="executive-label">
                  Paciente
                </label>
                <input
                  id="filter-paciente"
                  type="text"
                  value={filters.paciente}
                  onChange={handleFilterChange('paciente')}
                  disabled={disabled}
                  placeholder="Nome do paciente"
                  className="executive-input text-sm"
                />
              </div>

              <div>
                <label htmlFor="filter-horario-consulta" className="executive-label">
                  Horário Consulta
                </label>
                <input
                  id="filter-horario-consulta"
                  type="time"
                  value={filters.horarioConsulta}
                  onChange={handleFilterChange('horarioConsulta')}
                  disabled={disabled}
                  className="executive-input text-sm"
                />
              </div>

              <div>
                <label htmlFor="filter-local-espera" className="executive-label">
                  Local Espera
                </label>
                <input
                  id="filter-local-espera"
                  type="text"
                  value={filters.localEspera}
                  onChange={handleFilterChange('localEspera')}
                  disabled={disabled}
                  placeholder="Local de espera"
                  className="executive-input text-sm"
                />
              </div>

              <div>
                <label htmlFor="filter-cidade-destino" className="executive-label">
                  Cidade Destino
                </label>
                <input
                  id="filter-cidade-destino"
                  type="text"
                  value={filters.cidadeDestino}
                  onChange={handleFilterChange('cidadeDestino')}
                  disabled={disabled}
                  placeholder="Cidade"
                  className="executive-input text-sm"
                />
              </div>

              <div>
                <label htmlFor="filter-horario-saida" className="executive-label">
                  Horário Saída
                </label>
                <input
                  id="filter-horario-saida"
                  type="time"
                  value={filters.horarioSaida}
                  onChange={handleFilterChange('horarioSaida')}
                  disabled={disabled}
                  className="executive-input text-sm"
                />
              </div>

              <div>
                <label htmlFor="filter-motorista" className="executive-label">
                  Motorista
                </label>
                <input
                  id="filter-motorista"
                  type="text"
                  value={filters.motorista}
                  onChange={handleFilterChange('motorista')}
                  disabled={disabled}
                  placeholder="Nome do motorista"
                  className="executive-input text-sm"
                />
              </div>

              <div>
                <label htmlFor="filter-veiculo" className="executive-label">
                  Veículo
                </label>
                <input
                  id="filter-veiculo"
                  type="text"
                  value={filters.veiculo}
                  onChange={handleFilterChange('veiculo')}
                  disabled={disabled}
                  placeholder="Veículo"
                  className="executive-input text-sm"
                />
              </div>

              <div>
                <label htmlFor="filter-placa" className="executive-label">
                  Placa
                </label>
                <input
                  id="filter-placa"
                  type="text"
                  value={filters.placa}
                  onChange={handleFilterChange('placa')}
                  disabled={disabled}
                  placeholder="Placa"
                  className="executive-input text-sm"
                />
              </div>

              <div>
                <label htmlFor="filter-km" className="executive-label">
                  KM
                </label>
                <input
                  id="filter-km"
                  type="text"
                  value={filters.kmPercorridos}
                  onChange={handleFilterChange('kmPercorridos')}
                  disabled={disabled}
                  placeholder="Ex.: 120,5"
                  inputMode="decimal"
                  className="executive-input text-sm"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <p className="text-sm leading-6 text-slate-500">
                {activeFilterCount > 0
                  ? `Filtros aplicados: ${filterSummary}`
                  : 'Sem filtros aplicados. O relatório considera todos os registros atualmente exibidos na base.'}
              </p>

              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  onClick={handleClearFilters}
                  disabled={disabled || activeFilterCount === 0}
                  className="executive-button-secondary"
                >
                  <RotateCcw className="w-4 h-4" />
                  Limpar filtros
                </button>

                <button
                  onClick={() => void handleGenerateReport()}
                  disabled={disabled || isExportingPdf || filteredTravels.length === 0}
                  className="executive-button-primary"
                >
                  <FileText className="w-4 h-4" />
                  {isExportingPdf ? 'Gerando PDF...' : 'Gerar relatório'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {travels.length === 0 ? (
        <div className="executive-empty-state m-6 p-12 text-center text-slate-500">
          Nenhum lançamento registrado ainda
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="executive-table executive-table-static-header min-w-[1080px]">
            <thead>
              <tr>
                <th className="px-4 py-4 text-left">Data</th>
                <th className="px-4 py-4 text-left">Paciente</th>
                <th className="px-4 py-4 text-left">Horário Consulta</th>
                <th className="px-4 py-4 text-left">Local Espera</th>
                <th className="px-4 py-4 text-left">Cidade Destino</th>
                <th className="px-4 py-4 text-left">Horário Saída</th>
                <th className="px-4 py-4 text-left">Motorista</th>
                <th className="px-4 py-4 text-left">Veículo</th>
                <th className="px-4 py-4 text-left">Placa</th>
                <th className="px-4 py-4 text-left">KM</th>
                <th className="px-4 py-4 text-left">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {filteredTravels.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-4 py-6 text-center text-sm text-slate-500">
                    Nenhum registro corresponde aos filtros informados.
                  </td>
                </tr>
              ) : (
                filteredTravels.map((travel) => (
                  <tr key={travel.id}>
                    <td className="px-4 py-3 text-sm font-semibold text-slate-700">
                      {format(parseISO(travel.data), 'dd/MM/yyyy', { locale: ptBR })}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-700">{travel.paciente}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{travel.horarioConsulta}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{travel.localEspera}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{travel.cidadeDestino}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{travel.horarioSaida}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{travel.motorista}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{travel.veiculo}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{travel.placa}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-slate-700">{travel.kmPercorridos.toFixed(1)}</td>
                    <td className="px-4 py-3 text-sm">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => onEdit(travel)}
                          disabled={disabled}
                          className="executive-icon-button"
                          title="Editar"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDelete(travel.id)}
                          disabled={disabled || deletingId === travel.id}
                          className="executive-icon-button text-red-600"
                          title={deletingId === travel.id ? 'Excluindo' : 'Excluir'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
