import { Travel } from './Dashboard';
import { Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface TravelTableProps {
  travels: Travel[];
  onDelete: (id: string) => void;
}

export function TravelTable({ travels, onDelete }: TravelTableProps) {
  if (travels.length === 0) {
    return (
      <div className="bg-white p-8 rounded-lg shadow-md border border-gray-200 text-center text-gray-500">
        Nenhum lançamento registrado ainda
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left text-sm text-gray-700">Data</th>
              <th className="px-4 py-3 text-left text-sm text-gray-700">Paciente</th>
              <th className="px-4 py-3 text-left text-sm text-gray-700">Horário Consulta</th>
              <th className="px-4 py-3 text-left text-sm text-gray-700">Local Espera</th>
              <th className="px-4 py-3 text-left text-sm text-gray-700">Cidade Destino</th>
              <th className="px-4 py-3 text-left text-sm text-gray-700">Horário Saída</th>
              <th className="px-4 py-3 text-left text-sm text-gray-700">Motorista</th>
              <th className="px-4 py-3 text-left text-sm text-gray-700">Veículo</th>
              <th className="px-4 py-3 text-left text-sm text-gray-700">Placa</th>
              <th className="px-4 py-3 text-left text-sm text-gray-700">KM</th>
              <th className="px-4 py-3 text-left text-sm text-gray-700">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {travels.map((travel) => (
              <tr key={travel.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-sm">
                  {format(new Date(travel.data), 'dd/MM/yyyy', { locale: ptBR })}
                </td>
                <td className="px-4 py-3 text-sm">{travel.paciente}</td>
                <td className="px-4 py-3 text-sm">{travel.horarioConsulta}</td>
                <td className="px-4 py-3 text-sm">{travel.localEspera}</td>
                <td className="px-4 py-3 text-sm">{travel.cidadeDestino}</td>
                <td className="px-4 py-3 text-sm">{travel.horarioSaida}</td>
                <td className="px-4 py-3 text-sm">{travel.motorista}</td>
                <td className="px-4 py-3 text-sm">{travel.veiculo}</td>
                <td className="px-4 py-3 text-sm">{travel.placa}</td>
                <td className="px-4 py-3 text-sm">{travel.kmPercorridos.toFixed(1)}</td>
                <td className="px-4 py-3 text-sm">
                  <button
                    onClick={() => onDelete(travel.id)}
                    className="text-red-600 hover:text-red-700 transition-colors"
                    title="Excluir"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
