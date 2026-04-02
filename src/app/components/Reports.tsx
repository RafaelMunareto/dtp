import { useState, useMemo } from 'react';
import { Travel } from './Dashboard';
import { Calendar, TrendingUp, MapPin, Users, Car, FileText } from 'lucide-react';
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface ReportsProps {
  travels: Travel[];
}

type PeriodType = 'dia' | 'semana' | 'mes' | 'customizado';

export function Reports({ travels }: ReportsProps) {
  const [periodType, setPeriodType] = useState<PeriodType>('mes');
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const filteredTravels = useMemo(() => {
    if (travels.length === 0) return [];

    const referenceDate = parseISO(selectedDate);

    switch (periodType) {
      case 'dia':
        return travels.filter(t => t.data === selectedDate);

      case 'semana': {
        const weekStart = startOfWeek(referenceDate, { locale: ptBR });
        const weekEnd = endOfWeek(referenceDate, { locale: ptBR });
        return travels.filter(t => {
          const travelDate = parseISO(t.data);
          return isWithinInterval(travelDate, { start: weekStart, end: weekEnd });
        });
      }

      case 'mes': {
        const monthStart = startOfMonth(referenceDate);
        const monthEnd = endOfMonth(referenceDate);
        return travels.filter(t => {
          const travelDate = parseISO(t.data);
          return isWithinInterval(travelDate, { start: monthStart, end: monthEnd });
        });
      }

      case 'customizado': {
        if (!startDate || !endDate) return [];
        const start = parseISO(startDate);
        const end = parseISO(endDate);
        return travels.filter(t => {
          const travelDate = parseISO(t.data);
          return isWithinInterval(travelDate, { start, end });
        });
      }

      default:
        return travels;
    }
  }, [travels, periodType, selectedDate, startDate, endDate]);

  const stats = useMemo(() => {
    const totalPacientes = filteredTravels.length;
    const totalKm = filteredTravels.reduce((sum, t) => sum + t.kmPercorridos, 0);
    const cidades = new Set(filteredTravels.map(t => t.cidadeDestino));
    const totalCidades = cidades.size;
    const motoristas = new Set(filteredTravels.map(t => t.motorista));
    const totalMotoristas = motoristas.size;
    const veiculos = new Set(filteredTravels.map(t => t.placa));
    const totalVeiculos = veiculos.size;

    const kmPorVeiculo = filteredTravels.reduce((acc, t) => {
      if (!acc[t.placa]) {
        acc[t.placa] = { veiculo: t.veiculo, placa: t.placa, km: 0, viagens: 0 };
      }
      acc[t.placa].km += t.kmPercorridos;
      acc[t.placa].viagens += 1;
      return acc;
    }, {} as Record<string, { veiculo: string; placa: string; km: number; viagens: number }>);

    const cidadesDetalhes = filteredTravels.reduce((acc, t) => {
      if (!acc[t.cidadeDestino]) {
        acc[t.cidadeDestino] = 0;
      }
      acc[t.cidadeDestino] += 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalPacientes,
      totalKm,
      totalCidades,
      totalMotoristas,
      totalVeiculos,
      cidades: Array.from(cidades),
      motoristas: Array.from(motoristas),
      kmPorVeiculo: Object.values(kmPorVeiculo).sort((a, b) => b.km - a.km),
      cidadesDetalhes: Object.entries(cidadesDetalhes).sort((a, b) => b[1] - a[1]),
    };
  }, [filteredTravels]);

  const getPeriodLabel = () => {
    const date = parseISO(selectedDate);
    switch (periodType) {
      case 'dia':
        return format(date, "dd 'de' MMMM 'de' yyyy", { locale: ptBR });
      case 'semana':
        const weekStart = startOfWeek(date, { locale: ptBR });
        const weekEnd = endOfWeek(date, { locale: ptBR });
        return `${format(weekStart, 'dd/MM/yyyy')} - ${format(weekEnd, 'dd/MM/yyyy')}`;
      case 'mes':
        return format(date, "MMMM 'de' yyyy", { locale: ptBR });
      case 'customizado':
        if (startDate && endDate) {
          return `${format(parseISO(startDate), 'dd/MM/yyyy')} - ${format(parseISO(endDate), 'dd/MM/yyyy')}`;
        }
        return 'Selecione as datas';
      default:
        return '';
    }
  };

  const generateTextReport = () => {
    const periodo = getPeriodLabel();

    let report = `RELATÓRIO DE TRANSPORTES DE PACIENTES\n`;
    report += `===========================================\n\n`;
    report += `Período: ${periodo}\n\n`;
    report += `1. RESUMO GERAL\n`;
    report += `   Total de Pacientes Transportados: ${stats.totalPacientes}\n`;
    report += `   Total de Quilômetros Percorridos: ${stats.totalKm.toFixed(1)} km\n`;
    report += `   Cidades Atendidas: ${stats.totalCidades}\n`;
    report += `   Veículos Utilizados: ${stats.totalVeiculos}\n\n`;

    report += `2. PACIENTES TRANSPORTADOS POR MUNICÍPIO\n`;
    stats.cidadesDetalhes.forEach(([cidade, count]) => {
      report += `   ${cidade}: ${count} pacientes\n`;
    });
    report += `\n   Total Geral: ${stats.totalPacientes} pacientes\n\n`;

    if (stats.kmPorVeiculo.length > 0) {
      report += `3. QUILOMETRAGEM POR VEÍCULO\n`;
      stats.kmPorVeiculo.forEach(item => {
        report += `   ${item.veiculo} (${item.placa})\n`;
        report += `      - Viagens: ${item.viagens}\n`;
        report += `      - KM: ${item.km.toFixed(1)} km\n`;
      });
    }

    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-transportes-${format(new Date(), 'yyyy-MM-dd')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2>Filtros de Período</h2>
          {filteredTravels.length > 0 && (
            <button
              onClick={generateTextReport}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
            >
              <FileText className="w-4 h-4" />
              Gerar Relatório
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <button
            onClick={() => setPeriodType('dia')}
            className={`px-4 py-2 rounded-md transition-colors ${
              periodType === 'dia'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Dia
          </button>
          <button
            onClick={() => setPeriodType('semana')}
            className={`px-4 py-2 rounded-md transition-colors ${
              periodType === 'semana'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Semana
          </button>
          <button
            onClick={() => setPeriodType('mes')}
            className={`px-4 py-2 rounded-md transition-colors ${
              periodType === 'mes'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Mês
          </button>
          <button
            onClick={() => setPeriodType('customizado')}
            className={`px-4 py-2 rounded-md transition-colors ${
              periodType === 'customizado'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Customizado
          </button>
        </div>

        {periodType !== 'customizado' ? (
          <div>
            <label htmlFor="selectedDate" className="block text-sm mb-1">
              Selecione a Data de Referência
            </label>
            <input
              id="selectedDate"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full md:w-auto px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="startDate" className="block text-sm mb-1">
                Data Inicial
              </label>
              <input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label htmlFor="endDate" className="block text-sm mb-1">
                Data Final
              </label>
              <input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        )}

        <div className="mt-4 p-3 bg-blue-50 rounded-md">
          <div className="flex items-center gap-2 text-blue-900">
            <Calendar className="w-5 h-5" />
            <span>Período: {getPeriodLabel()}</span>
          </div>
        </div>
      </div>

      {/* Resumo Estatístico */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm text-gray-600">Pacientes Transportados</div>
            <Users className="w-8 h-8 text-blue-600" />
          </div>
          <div className="text-3xl">{stats.totalPacientes}</div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm text-gray-600">Total de KM</div>
            <TrendingUp className="w-8 h-8 text-green-600" />
          </div>
          <div className="text-3xl">{stats.totalKm.toFixed(1)}</div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm text-gray-600">Cidades Atendidas</div>
            <MapPin className="w-8 h-8 text-purple-600" />
          </div>
          <div className="text-3xl">{stats.totalCidades}</div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm text-gray-600">Veículos Utilizados</div>
            <Car className="w-8 h-8 text-orange-600" />
          </div>
          <div className="text-3xl">{stats.totalVeiculos}</div>
        </div>
      </div>

      {/* Gráficos */}
      {filteredTravels.length > 0 && (
        <>
          {/* Gráfico de Pacientes por Cidade */}
          <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
            <h3 className="mb-6">Pacientes Transportados por Cidade</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={stats.cidadesDetalhes.map(([cidade, count]) => ({
                      name: cidade,
                      value: count,
                    }))}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {stats.cidadesDetalhes.map((_, index) => {
                      const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];
                      return <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />;
                    })}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>

              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={stats.cidadesDetalhes.map(([cidade, count]) => ({
                  cidade,
                  pacientes: count,
                }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="cidade" angle={-45} textAnchor="end" height={80} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="pacientes" fill="#3b82f6" name="Pacientes" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Gráfico de KM por Veículo */}
          {stats.kmPorVeiculo.length > 0 && (
            <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
              <h3 className="mb-6">Quilometragem por Veículo</h3>
              <ResponsiveContainer width="100%" height={350}>
                <BarChart
                  data={stats.kmPorVeiculo.map(item => ({
                    nome: `${item.veiculo} (${item.placa})`,
                    km: parseFloat(item.km.toFixed(1)),
                    viagens: item.viagens,
                  }))}
                  margin={{ top: 5, right: 30, left: 20, bottom: 80 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="nome" angle={-45} textAnchor="end" height={100} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="km" fill="#10b981" name="Quilômetros" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </>
      )}

      {/* Detalhamento por Veículo */}
      {stats.kmPorVeiculo.length > 0 && (
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <h3 className="mb-4">Tabela Detalhada - Quilometragem por Veículo</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-sm text-gray-700">Veículo</th>
                  <th className="px-4 py-3 text-left text-sm text-gray-700">Placa</th>
                  <th className="px-4 py-3 text-left text-sm text-gray-700">Viagens</th>
                  <th className="px-4 py-3 text-left text-sm text-gray-700">Total KM</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {stats.kmPorVeiculo.map((item, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm">{item.veiculo}</td>
                    <td className="px-4 py-3 text-sm">{item.placa}</td>
                    <td className="px-4 py-3 text-sm">{item.viagens}</td>
                    <td className="px-4 py-3 text-sm">{item.km.toFixed(1)} km</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detalhamento por Cidade */}
      {stats.cidadesDetalhes.length > 0 && (
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <h3 className="mb-4">Viagens por Cidade</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {stats.cidadesDetalhes.map(([cidade, count], index) => (
              <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-md">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-gray-600" />
                  <span className="text-sm">{cidade}</span>
                </div>
                <span className="text-sm bg-blue-100 text-blue-800 px-2 py-1 rounded">
                  {count} {count === 1 ? 'viagem' : 'viagens'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {filteredTravels.length === 0 && (
        <div className="bg-white p-8 rounded-lg shadow-md border border-gray-200 text-center text-gray-500">
          Nenhum registro encontrado para o período selecionado
        </div>
      )}
    </div>
  );
}
