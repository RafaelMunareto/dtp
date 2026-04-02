import type { Travel } from './Dashboard';
import { Pencil, Trash2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface TravelTableProps {
  travels: Travel[];
  onEdit: (travel: Travel) => void;
  onDelete: (id: string) => void;
  deletingId?: string | null;
  disabled?: boolean;
}

export function TravelTable({
  travels,
  onEdit,
  onDelete,
  deletingId = null,
  disabled = false,
}: TravelTableProps) {
  if (travels.length === 0) {
    return (
      <div className="executive-empty-state p-12 text-center text-slate-500">
        Nenhum lançamento registrado ainda
      </div>
    );
  }

  return (
    <div className="executive-surface overflow-hidden">
      <div className="flex flex-col gap-4 border-b border-slate-200/80 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="executive-kicker-light">Base Operacional</span>
          <h3 className="mt-3 text-2xl text-slate-950">Lançamentos registrados</h3>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Revise rapidamente os registros, edite quando necessário e mantenha a operação íntegra.
          </p>
        </div>

        <div className="rounded-full border border-slate-200/80 bg-white px-4 py-2 text-sm font-semibold text-slate-600 shadow-[0_10px_24px_rgba(15,23,42,0.06)]">
          {travels.length} {travels.length === 1 ? 'registro' : 'registros'}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="executive-table min-w-[1080px]">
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
            {travels.map((travel) => (
              <tr key={travel.id}>
                <td className="px-4 py-4 text-sm font-semibold text-slate-700">
                  {format(parseISO(travel.data), 'dd/MM/yyyy', { locale: ptBR })}
                </td>
                <td className="px-4 py-4 text-sm text-slate-700">{travel.paciente}</td>
                <td className="px-4 py-4 text-sm text-slate-600">{travel.horarioConsulta}</td>
                <td className="px-4 py-4 text-sm text-slate-600">{travel.localEspera}</td>
                <td className="px-4 py-4 text-sm text-slate-600">{travel.cidadeDestino}</td>
                <td className="px-4 py-4 text-sm text-slate-600">{travel.horarioSaida}</td>
                <td className="px-4 py-4 text-sm text-slate-600">{travel.motorista}</td>
                <td className="px-4 py-4 text-sm text-slate-600">{travel.veiculo}</td>
                <td className="px-4 py-4 text-sm text-slate-600">{travel.placa}</td>
                <td className="px-4 py-4 text-sm font-semibold text-slate-700">{travel.kmPercorridos.toFixed(1)}</td>
                <td className="px-4 py-4 text-sm">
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
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
