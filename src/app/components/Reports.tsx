import { startTransition, useDeferredValue, useEffect, useState } from 'react';
import type { Travel } from './Dashboard';
import { Calendar, TrendingUp, MapPin, Users, Car, FileText } from 'lucide-react';
import {
  addDays,
  addMonths,
  addWeeks,
  endOfISOWeek,
  endOfMonth,
  format,
  getISOWeek,
  getISOWeekYear,
  isWithinInterval,
  parseISO,
  startOfISOWeek,
  startOfMonth,
  subDays,
  subMonths,
  subWeeks,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  buildTravelStats,
  exportTravelsPdfReport,
  type TravelReportStats,
} from '../lib/travel-report';

interface ReportsProps {
  travels: Travel[];
}

type PeriodType = 'dia' | 'semana' | 'mes' | 'customizado';

type ReportStats = TravelReportStats;

type ReportView = {
  filteredTravels: Travel[];
  stats: ReportStats;
  periodLabel: string;
};

type CityChartItem = {
  cidade: string;
  cidadeCurta: string;
  pacientes: number;
  fill: string;
  share: number;
};

type VehicleChartItem = {
  veiculo: string;
  nome: string;
  nomeCurto: string;
  placa: string;
  viagens: number;
  km: number;
  fill: string;
};

type ChartTooltipPayloadItem = {
  color?: string;
  name?: string;
  value?: number | string;
  payload?: Record<string, string | number | undefined>;
};

interface ExecutiveChartTooltipProps {
  active?: boolean;
  payload?: ChartTooltipPayloadItem[];
  label?: string;
  titleFormatter?: (label: string, payload: ChartTooltipPayloadItem[]) => string;
  valueFormatter?: (value: number | string, entry: ChartTooltipPayloadItem) => string;
}

const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

const emptyStats: ReportStats = {
  totalPacientes: 0,
  totalKm: 0,
  totalCidades: 0,
  totalMotoristas: 0,
  totalVeiculos: 0,
  cidades: [],
  motoristas: [],
  kmPorVeiculo: [],
  cidadesDetalhes: [],
};

function getWeekValueFromDate(dateString: string) {
  const date = parseISO(dateString);
  const week = String(getISOWeek(date)).padStart(2, '0');
  const year = getISOWeekYear(date);
  return `${year}-W${week}`;
}

function parseWeekValue(weekValue: string) {
  const [yearPart, weekPart] = weekValue.split('-W');
  const year = Number(yearPart);
  const week = Number(weekPart);

  if (Number.isNaN(year) || Number.isNaN(week)) {
    return null;
  }

  const firstWeekReference = new Date(year, 0, 4);
  return format(addWeeks(startOfISOWeek(firstWeekReference), week - 1), 'yyyy-MM-dd');
}

function shiftReferenceDate(periodType: PeriodType, selectedDate: string, direction: -1 | 1) {
  const currentDate = parseISO(selectedDate);

  switch (periodType) {
    case 'dia':
      return format(direction < 0 ? subDays(currentDate, 1) : addDays(currentDate, 1), 'yyyy-MM-dd');
    case 'semana':
      return format(direction < 0 ? subWeeks(currentDate, 1) : addWeeks(currentDate, 1), 'yyyy-MM-dd');
    case 'mes':
      return format(direction < 0 ? subMonths(currentDate, 1) : addMonths(currentDate, 1), 'yyyy-MM-dd');
    default:
      return selectedDate;
  }
}

function getPeriodLabel(periodType: PeriodType, selectedDate: string, startDate: string, endDate: string) {
  const date = parseISO(selectedDate);

  switch (periodType) {
    case 'dia':
      return format(date, "dd 'de' MMMM 'de' yyyy", { locale: ptBR });
    case 'semana': {
      const weekStart = startOfISOWeek(date);
      const weekEnd = endOfISOWeek(date);
      return `Semana ${getISOWeek(date)} · ${format(weekStart, 'dd/MM/yyyy')} - ${format(weekEnd, 'dd/MM/yyyy')}`;
    }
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
}

function filterTravels(
  travels: Travel[],
  periodType: PeriodType,
  selectedDate: string,
  startDate: string,
  endDate: string,
) {
  if (travels.length === 0) {
    return [];
  }

  const referenceDate = parseISO(selectedDate);

  switch (periodType) {
    case 'dia':
      return travels.filter(travel => travel.data === selectedDate);
    case 'semana': {
      const weekStart = startOfISOWeek(referenceDate);
      const weekEnd = endOfISOWeek(referenceDate);
      return travels.filter(travel => {
        const travelDate = parseISO(travel.data);
        return isWithinInterval(travelDate, { start: weekStart, end: weekEnd });
      });
    }
    case 'mes': {
      const monthStart = startOfMonth(referenceDate);
      const monthEnd = endOfMonth(referenceDate);
      return travels.filter(travel => {
        const travelDate = parseISO(travel.data);
        return isWithinInterval(travelDate, { start: monthStart, end: monthEnd });
      });
    }
    case 'customizado': {
      if (!startDate || !endDate) {
        return [];
      }

      const start = parseISO(startDate);
      const end = parseISO(endDate);

      return travels.filter(travel => {
        const travelDate = parseISO(travel.data);
        return isWithinInterval(travelDate, { start, end });
      });
    }
    default:
      return travels;
  }
}

function buildReportView(
  travels: Travel[],
  periodType: PeriodType,
  selectedDate: string,
  startDate: string,
  endDate: string,
): ReportView {
  const filteredTravels = filterTravels(travels, periodType, selectedDate, startDate, endDate);

  return {
    filteredTravels,
    stats: buildTravelStats(filteredTravels),
    periodLabel: getPeriodLabel(periodType, selectedDate, startDate, endDate),
  };
}

function truncateChartLabel(value: string, maxLength: number) {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength - 1)}…`;
}

function formatChartMetric(value: number | string) {
  if (typeof value !== 'number') {
    return String(value);
  }

  const hasDecimal = !Number.isInteger(value);

  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: hasDecimal ? 1 : 0,
    maximumFractionDigits: 1,
  });
}

function ExecutiveChartTooltip({
  active,
  payload,
  label,
  titleFormatter,
  valueFormatter,
}: ExecutiveChartTooltipProps) {
  if (!active || !payload?.length) {
    return null;
  }

  const title = titleFormatter?.(String(label ?? ''), payload) ?? String(label ?? '');

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
      <div className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-slate-400">
        {title}
      </div>

      <div className="mt-2 space-y-2">
        {payload.map((entry, index) => (
          <div key={`${entry.name ?? 'item'}-${index}`} className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: entry.color ?? '#0f4c81' }}
              />
              <span>{entry.name}</span>
            </div>
            <span className="text-sm font-semibold text-slate-950">
              {valueFormatter?.(entry.value ?? '', entry) ?? formatChartMetric(entry.value ?? '')}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReportsLoading({ message = 'Gerando relatório...' }: { message?: string }) {
  return (
    <div className="space-y-4">
      <div className="executive-surface p-4 sm:p-5">
        <div className="flex items-center gap-3 text-slate-700">
          <div className="h-3 w-3 rounded-full bg-sky-600 animate-pulse" />
          <span className="text-sm font-semibold">{message}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="executive-stat-card p-4 animate-pulse">
            <div className="mb-4 h-4 w-24 rounded-full bg-slate-200" />
            <div className="h-8 w-16 rounded-full bg-slate-200" />
          </div>
        ))}
      </div>

      <div className="executive-surface p-4 sm:p-5 animate-pulse">
        <div className="mb-5 h-6 w-56 rounded-full bg-slate-200" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="h-64 rounded-xl bg-slate-100" />
          <div className="h-64 rounded-xl bg-slate-100" />
        </div>
      </div>
    </div>
  );
}

export function Reports({ travels }: ReportsProps) {
  const [periodType, setPeriodType] = useState<PeriodType>('mes');
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const deferredTravels = useDeferredValue(travels);
  const [reportView, setReportView] = useState<ReportView>(() =>
    buildReportView([], 'mes', format(new Date(), 'yyyy-MM-dd'), '', ''),
  );
  const [isPreparing, setIsPreparing] = useState(true);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  useEffect(() => {
    let active = true;
    let frameId = 0;

    setIsPreparing(true);

    frameId = window.requestAnimationFrame(() => {
      const nextView = buildReportView(
        deferredTravels,
        periodType,
        selectedDate,
        startDate,
        endDate,
      );

      if (!active) {
        return;
      }

      startTransition(() => {
        setReportView(nextView);
        setIsPreparing(false);
      });
    });

    return () => {
      active = false;
      window.cancelAnimationFrame(frameId);
    };
  }, [deferredTravels, endDate, periodType, selectedDate, startDate]);

  const { filteredTravels, stats, periodLabel } = reportView;
  const cityChartData: CityChartItem[] = stats.cidadesDetalhes.map(([cidade, count], index) => ({
    cidade,
    cidadeCurta: truncateChartLabel(cidade, 13),
    pacientes: count,
    fill: PIE_COLORS[index % PIE_COLORS.length],
    share: stats.totalPacientes > 0 ? (count / stats.totalPacientes) * 100 : 0,
  }));
  const cityComparisonData = cityChartData.slice(0, 8);
  const remainingCityData = cityChartData.slice(6);
  const cityPieData =
    remainingCityData.length > 0
      ? [
          ...cityChartData.slice(0, 6),
          {
            cidade: 'Outros',
            cidadeCurta: 'Outros',
            pacientes: remainingCityData.reduce((sum, item) => sum + item.pacientes, 0),
            fill: '#CBD5E1',
            share: remainingCityData.reduce((sum, item) => sum + item.share, 0),
          },
        ]
      : cityChartData;
  const vehicleChartData: VehicleChartItem[] = stats.kmPorVeiculo.slice(0, 8).map((item, index) => ({
    veiculo: item.veiculo,
    nome: `${item.veiculo} (${item.placa})`,
    nomeCurto: truncateChartLabel(item.veiculo, 17),
    placa: item.placa,
    viagens: item.viagens,
    km: Number(item.km.toFixed(1)),
    fill: PIE_COLORS[index % PIE_COLORS.length],
  }));
  const maxCityPatients = cityComparisonData[0]?.pacientes ?? 0;

  const handlePeriodTypeChange = (nextPeriodType: PeriodType) => {
    setPeriodType(nextPeriodType);

    if (nextPeriodType === 'semana') {
      setSelectedDate(format(startOfISOWeek(parseISO(selectedDate)), 'yyyy-MM-dd'));
    }

    if (nextPeriodType === 'mes') {
      setSelectedDate(format(startOfMonth(parseISO(selectedDate)), 'yyyy-MM-dd'));
    }
  };

  const handleShiftPeriod = (direction: -1 | 1) => {
    setSelectedDate(currentDate => shiftReferenceDate(periodType, currentDate, direction));
  };

  const generatePdfReport = async () => {
    try {
      setIsExportingPdf(true);
      await exportTravelsPdfReport({
        travels: filteredTravels,
        contextLabel: 'Período',
        contextValue: periodLabel,
        subtitle: 'Visão consolidada do período selecionado',
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="executive-surface p-4 sm:p-5">
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="executive-kicker-light">Leitura Gerencial</span>
            <h2 className="mt-2 text-xl text-slate-950">Recorte e análise do período</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Navegue entre dia, semana, mês ou intervalo customizado para consolidar a
              operação e preparar a documentação executiva.
            </p>
          </div>

          {filteredTravels.length > 0 && (
            <button
              onClick={() => void generatePdfReport()}
              disabled={isPreparing || isExportingPdf}
              className="executive-button-primary"
            >
              <FileText className="w-4 h-4" />
              {isExportingPdf ? 'Gerando PDF...' : 'Gerar PDF'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <button
            onClick={() => handlePeriodTypeChange('dia')}
            className={`rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
              periodType === 'dia'
                ? 'bg-slate-950 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Dia
          </button>
          <button
            onClick={() => handlePeriodTypeChange('semana')}
            className={`rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
              periodType === 'semana'
                ? 'bg-slate-950 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Semana
          </button>
          <button
            onClick={() => handlePeriodTypeChange('mes')}
            className={`rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
              periodType === 'mes'
                ? 'bg-slate-950 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Mês
          </button>
          <button
            onClick={() => handlePeriodTypeChange('customizado')}
            className={`rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
              periodType === 'customizado'
                ? 'bg-slate-950 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            De / Até
          </button>
        </div>

        {periodType !== 'customizado' ? (
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="w-full lg:max-w-sm">
              <label
                htmlFor={periodType === 'semana' ? 'selectedWeek' : periodType === 'mes' ? 'selectedMonth' : 'selectedDate'}
                className="executive-label"
              >
                {periodType === 'dia'
                  ? 'Selecione o dia'
                  : periodType === 'semana'
                    ? 'Selecione a semana'
                    : 'Selecione o mês'}
              </label>

              {periodType === 'dia' && (
                <input
                  id="selectedDate"
                  type="date"
                  value={selectedDate}
                  onChange={(event) => setSelectedDate(event.target.value)}
                  className="executive-input"
                />
              )}

              {periodType === 'semana' && (
                <input
                  id="selectedWeek"
                  type="week"
                  value={getWeekValueFromDate(selectedDate)}
                  onChange={(event) => {
                    const parsedWeek = parseWeekValue(event.target.value);
                    if (parsedWeek) {
                      setSelectedDate(parsedWeek);
                    }
                  }}
                  className="executive-input"
                />
              )}

              {periodType === 'mes' && (
                <input
                  id="selectedMonth"
                  type="month"
                  value={selectedDate.slice(0, 7)}
                  onChange={(event) => setSelectedDate(`${event.target.value}-01`)}
                  className="executive-input"
                />
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleShiftPeriod(-1)}
                className="executive-button-secondary"
              >
                Anterior
              </button>
              <button
                type="button"
                onClick={() => handleShiftPeriod(1)}
                className="executive-button-secondary"
              >
                Próximo
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="startDate" className="executive-label">
                Data Inicial
              </label>
              <input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                max={endDate || undefined}
                className="executive-input"
              />
            </div>
            <div>
              <label htmlFor="endDate" className="executive-label">
                Data Final
              </label>
              <input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
                min={startDate || undefined}
                className="executive-input"
              />
            </div>
          </div>
        )}

        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <div className="flex items-center gap-2 text-slate-800">
            <Calendar className="w-5 h-5" />
            <span>Período: {periodLabel}</span>
          </div>
          {isPreparing && (
            <div className="mt-2 text-sm text-slate-500">Atualizando indicadores e gráficos...</div>
          )}
        </div>
      </div>

      {isPreparing ? (
        <ReportsLoading />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="executive-stat-card p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm text-slate-500">Pacientes Transportados</div>
                <Users className="w-8 h-8 text-sky-700" />
              </div>
              <div className="text-2xl text-slate-950">{stats.totalPacientes}</div>
            </div>

            <div className="executive-stat-card p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm text-slate-500">Total de KM</div>
                <TrendingUp className="w-8 h-8 text-green-600" />
              </div>
              <div className="text-2xl text-slate-950">{stats.totalKm.toFixed(1)}</div>
            </div>

            <div className="executive-stat-card p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm text-slate-500">Cidades Atendidas</div>
                <MapPin className="w-8 h-8 text-violet-600" />
              </div>
              <div className="text-2xl text-slate-950">{stats.totalCidades}</div>
            </div>

            <div className="executive-stat-card p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm text-slate-500">Veículos Utilizados</div>
                <Car className="w-8 h-8 text-orange-600" />
              </div>
              <div className="text-2xl text-slate-950">{stats.totalVeiculos}</div>
            </div>
          </div>

          {filteredTravels.length > 0 && (
            <>
              <div className="grid gap-4 xl:grid-cols-[1.12fr_0.88fr]">
                <div className="executive-surface executive-surface-static executive-lazy-section p-4 sm:p-5">
                  <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                      <span className="executive-kicker-light">Distribuição Territorial</span>
                      <h3 className="mt-2 text-xl text-slate-950">Pacientes por município</h3>
                      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                        Uma visualização mais limpa para identificar concentração de deslocamentos
                        no período analisado.
                      </p>
                    </div>

                    <div className="rounded-full border border-slate-200/80 bg-white px-3 py-1.5 text-sm font-semibold text-slate-600">
                      Top {cityComparisonData.length} municípios em destaque
                    </div>
                  </div>

                  <div className="grid gap-4 xl:grid-cols-[0.92fr_1.08fr]">
                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                      <div className="relative h-[320px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={cityPieData}
                              dataKey="pacientes"
                              nameKey="cidade"
                              innerRadius={78}
                              outerRadius={116}
                              startAngle={92}
                              endAngle={-268}
                              paddingAngle={3}
                              cornerRadius={10}
                              stroke="#f8fafc"
                              strokeWidth={4}
                            >
                              {cityPieData.map((item) => (
                                <Cell key={item.cidade} fill={item.fill} />
                              ))}
                            </Pie>
                            <Tooltip
                              content={
                                <ExecutiveChartTooltip
                                  titleFormatter={(_, payload) =>
                                    `Município · ${String(payload[0]?.payload?.cidade ?? '')}`
                                  }
                                  valueFormatter={(value) => `${formatChartMetric(value)} pacientes`}
                                />
                              }
                            />
                          </PieChart>
                        </ResponsiveContainer>

                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 text-center">
                            <div className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-slate-400">
                              Total do período
                            </div>
                            <div className="mt-2 text-2xl font-bold tracking-[-0.03em] text-slate-950">
                              {stats.totalPacientes}
                            </div>
                            <div className="mt-1 text-sm text-slate-500">pacientes</div>
                          </div>
                        </div>
                      </div>

                      {cityChartData.length > 6 && (
                        <div className="px-3 pb-2 text-center text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                          Municípios além do top 6 foram agrupados em "Outros"
                        </div>
                      )}
                    </div>

                    <div className="space-y-3">
                      {cityComparisonData.map((item, index) => (
                        <div
                          key={item.cidade}
                          className="rounded-xl border border-slate-200 bg-white p-3.5"
                        >
                          <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                              <span
                                className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
                                style={{ backgroundColor: item.fill }}
                              >
                                {String(index + 1).padStart(2, '0')}
                              </span>
                              <div>
                                <div className="text-sm font-semibold text-slate-800">
                                  {item.cidade}
                                </div>
                                <div className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-slate-400">
                                  {item.share.toFixed(1)}% do período
                                </div>
                              </div>
                            </div>

                            <div className="text-right">
                              <div className="text-lg font-semibold text-slate-950">
                                {item.pacientes}
                              </div>
                              <div className="text-xs text-slate-400">pacientes</div>
                            </div>
                          </div>

                          <div className="mt-4 h-2 rounded-full bg-slate-200/85">
                            <div
                              className="h-2 rounded-full"
                              style={{
                                width: `${maxCityPatients > 0 ? (item.pacientes / maxCityPatients) * 100 : 0}%`,
                                backgroundColor: item.fill,
                              }}
                            />
                          </div>
                        </div>
                      ))}

                      {cityChartData.length > cityComparisonData.length && (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-500">
                          Mais {cityChartData.length - cityComparisonData.length} municípios seguem
                          disponíveis na tabela detalhada do relatório.
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="executive-surface executive-surface-static executive-lazy-section p-4 sm:p-5">
                  <div className="mb-6">
                    <span className="executive-kicker-light">Comparativo Visual</span>
                    <h3 className="mt-2 text-xl text-slate-950">Ranking de municípios</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      Comparação direta dos destinos com maior volume de atendimentos.
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <ResponsiveContainer width="100%" height={352}>
                      <BarChart
                        data={cityComparisonData}
                        layout="vertical"
                        margin={{ top: 8, right: 18, left: 0, bottom: 8 }}
                      >
                        <CartesianGrid
                          vertical={false}
                          strokeDasharray="4 4"
                          stroke="rgba(148,163,184,0.3)"
                        />
                        <XAxis
                          type="number"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: '#64748b', fontSize: 12 }}
                        />
                        <YAxis
                          type="category"
                          dataKey="cidadeCurta"
                          width={96}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: '#334155', fontSize: 12, fontWeight: 700 }}
                        />
                        <Tooltip
                          cursor={{ fill: 'rgba(15,76,129,0.06)' }}
                          content={
                            <ExecutiveChartTooltip
                              titleFormatter={(_, payload) =>
                                `Município · ${String(payload[0]?.payload?.cidade ?? '')}`
                              }
                              valueFormatter={(value) => `${formatChartMetric(value)} pacientes`}
                            />
                          }
                        />
                        <Bar dataKey="pacientes" radius={[0, 14, 14, 0]} barSize={18}>
                          {cityComparisonData.map((item) => (
                            <Cell key={item.cidade} fill={item.fill} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {vehicleChartData.length > 0 && (
                <div className="executive-surface executive-surface-static executive-lazy-section p-4 sm:p-5">
                  <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                      <span className="executive-kicker-light">Desempenho da Frota</span>
                      <h3 className="mt-2 text-xl text-slate-950">Quilometragem por veículo</h3>
                      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                        Leitura horizontal para destacar rapidamente os veículos mais utilizados
                        no período selecionado.
                      </p>
                    </div>

                    <div className="rounded-full border border-slate-200/80 bg-white px-3 py-1.5 text-sm font-semibold text-slate-600">
                      Top {vehicleChartData.length} veículos por quilometragem
                    </div>
                  </div>

                  <div className="grid gap-4 xl:grid-cols-[1.06fr_0.94fr]">
                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                      <ResponsiveContainer width="100%" height={360}>
                        <BarChart
                          data={vehicleChartData}
                          layout="vertical"
                          margin={{ top: 8, right: 18, left: 0, bottom: 8 }}
                        >
                          <CartesianGrid
                            vertical={false}
                            strokeDasharray="4 4"
                            stroke="rgba(148,163,184,0.28)"
                          />
                          <XAxis
                            type="number"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#64748b', fontSize: 12 }}
                          />
                          <YAxis
                            type="category"
                            dataKey="nomeCurto"
                            width={112}
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#334155', fontSize: 11, fontWeight: 700 }}
                          />
                          <Tooltip
                            cursor={{ fill: 'rgba(16,185,129,0.06)' }}
                            content={
                              <ExecutiveChartTooltip
                                titleFormatter={(_, payload) =>
                                  `Veículo · ${String(payload[0]?.payload?.nome ?? '')}`
                                }
                                valueFormatter={(value, entry) => {
                                  const viagens = Number(entry.payload?.viagens ?? 0);
                                  return `${formatChartMetric(value)} km · ${viagens} ${viagens === 1 ? 'viagem' : 'viagens'}`;
                                }}
                              />
                            }
                          />
                          <Bar dataKey="km" radius={[0, 16, 16, 0]} barSize={18}>
                            {vehicleChartData.map((item) => (
                              <Cell key={item.placa} fill={item.fill} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="space-y-3">
                      {vehicleChartData.map((item, index) => (
                        <div
                          key={item.placa}
                          className="rounded-xl border border-slate-200 bg-white p-3.5"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-start gap-3">
                              <span
                                className="mt-0.5 h-3 w-3 rounded-full"
                                style={{ backgroundColor: item.fill }}
                              />
                              <div>
                                <div className="text-sm font-semibold text-slate-800">
                                  {item.veiculo}
                                </div>
                                <div className="mt-1 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-slate-400">
                                  {item.placa} · posição {index + 1}
                                </div>
                              </div>
                            </div>

                            <div className="rounded-full bg-slate-950 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-white">
                              {item.viagens} {item.viagens === 1 ? 'viagem' : 'viagens'}
                            </div>
                          </div>

                          <div className="mt-4 flex items-end justify-between gap-4">
                            <div>
                              <div className="text-xl font-bold tracking-[-0.03em] text-slate-950">
                                {item.km.toFixed(1)} km
                              </div>
                              <div className="mt-1 text-sm text-slate-500">
                                acumulados no período
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}

                      {stats.kmPorVeiculo.length > vehicleChartData.length && (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-500">
                          Os demais veículos continuam listados na tabela detalhada abaixo.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {stats.kmPorVeiculo.length > 0 && (
            <div className="executive-surface executive-surface-static executive-lazy-section p-4 sm:p-5">
              <h3 className="mb-4">Tabela Detalhada - Quilometragem por Veículo</h3>
              <div className="overflow-x-auto">
                <table className="executive-table executive-table-static-header min-w-[640px]">
                  <thead>
                    <tr>
                      <th className="px-4 py-4 text-left">Veículo</th>
                      <th className="px-4 py-4 text-left">Placa</th>
                      <th className="px-4 py-4 text-left">Viagens</th>
                      <th className="px-4 py-4 text-left">Total KM</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80">
                    {stats.kmPorVeiculo.map((item) => (
                      <tr key={item.placa}>
                        <td className="px-4 py-4 text-sm text-slate-700">{item.veiculo}</td>
                        <td className="px-4 py-4 text-sm text-slate-600">{item.placa}</td>
                        <td className="px-4 py-4 text-sm text-slate-600">{item.viagens}</td>
                        <td className="px-4 py-4 text-sm font-semibold text-slate-700">{item.km.toFixed(1)} km</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {filteredTravels.length === 0 && (
            <div className="executive-empty-state p-12 text-center text-slate-500">
              Nenhum registro encontrado para o período selecionado
            </div>
          )}
        </>
      )}
    </div>
  );
}
