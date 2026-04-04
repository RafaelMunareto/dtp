import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { Travel } from '../components/Dashboard';

export type VehicleStats = {
  veiculo: string;
  placa: string;
  km: number;
  viagens: number;
};

export type TravelReportStats = {
  totalPacientes: number;
  totalKm: number;
  totalCidades: number;
  totalMotoristas: number;
  totalVeiculos: number;
  cidades: string[];
  motoristas: string[];
  kmPorVeiculo: VehicleStats[];
  cidadesDetalhes: Array<[string, number]>;
};

type ExportTravelsPdfReportOptions = {
  travels: Travel[];
  contextLabel: string;
  contextValue: string;
  title?: string;
  subtitle?: string;
  organizationLabel?: string;
  fileNamePrefix?: string;
};

type UniqueTripSummary = {
  data: string;
  horarioSaida: string;
  cidadeDestino: string;
  motorista: string;
  veiculo: string;
  placa: string;
  kmPercorridos: number;
};

function normalizeTripKeyPart(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .trim();
}

function buildTravelTripKey(travel: Travel) {
  return [
    travel.data,
    normalizeTripKeyPart(travel.horarioSaida),
    normalizeTripKeyPart(travel.cidadeDestino),
    normalizeTripKeyPart(travel.motorista),
    normalizeTripKeyPart(travel.veiculo),
    normalizeTripKeyPart(travel.placa),
  ].join('|');
}

export function buildUniqueTripSummaries(travels: Travel[]) {
  const uniqueTrips = new Map<string, UniqueTripSummary>();

  travels.forEach(travel => {
    const tripKey = buildTravelTripKey(travel);
    const currentTrip = uniqueTrips.get(tripKey);

    if (!currentTrip) {
      uniqueTrips.set(tripKey, {
        data: travel.data,
        horarioSaida: travel.horarioSaida,
        cidadeDestino: travel.cidadeDestino,
        motorista: travel.motorista,
        veiculo: travel.veiculo,
        placa: travel.placa,
        kmPercorridos: travel.kmPercorridos,
      });
      return;
    }

    currentTrip.kmPercorridos = Math.max(currentTrip.kmPercorridos, travel.kmPercorridos);
  });

  return Array.from(uniqueTrips.values());
}

export function buildTravelStats(travels: Travel[]): TravelReportStats {
  const totalPacientes = travels.length;
  const uniqueTrips = buildUniqueTripSummaries(travels);
  const totalKm = uniqueTrips.reduce((sum, trip) => sum + trip.kmPercorridos, 0);
  const cidades = new Set(travels.map(travel => travel.cidadeDestino));
  const motoristas = new Set(travels.map(travel => travel.motorista));
  const veiculos = new Set(travels.map(travel => travel.placa));

  const kmPorVeiculo = uniqueTrips.reduce((acc, trip) => {
    if (!acc[trip.placa]) {
      acc[trip.placa] = { veiculo: trip.veiculo, placa: trip.placa, km: 0, viagens: 0 };
    }

    acc[trip.placa].km += trip.kmPercorridos;
    acc[trip.placa].viagens += 1;
    return acc;
  }, {} as Record<string, VehicleStats>);

  const cidadesDetalhes = travels.reduce((acc, travel) => {
    if (!acc[travel.cidadeDestino]) {
      acc[travel.cidadeDestino] = 0;
    }

    acc[travel.cidadeDestino] += 1;
    return acc;
  }, {} as Record<string, number>);

  return {
    totalPacientes,
    totalKm,
    totalCidades: cidades.size,
    totalMotoristas: motoristas.size,
    totalVeiculos: veiculos.size,
    cidades: Array.from(cidades),
    motoristas: Array.from(motoristas),
    kmPorVeiculo: Object.values(kmPorVeiculo).sort((a, b) => b.km - a.km),
    cidadesDetalhes: Object.entries(cidadesDetalhes).sort((a, b) => b[1] - a[1]),
  };
}

export async function exportTravelsPdfReport({
  travels,
  contextLabel,
  contextValue,
  title = 'Relatório de Transporte de Pacientes',
  subtitle = 'Visão consolidada do recorte selecionado',
  organizationLabel = 'Prefeitura Municipal',
  fileNamePrefix = 'relatorio-transportes',
}: ExportTravelsPdfReportOptions) {
  const stats = buildTravelStats(travels);
  const [{ jsPDF }, autoTableModule] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  const autoTable = autoTableModule.default;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const generatedAt = format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });

  const addSectionTitle = (sectionTitle: string, y: number) => {
    doc.setFillColor(239, 246, 255);
    doc.roundedRect(margin, y, pageWidth - (margin * 2), 10, 3, 3, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(30, 64, 175);
    doc.text(sectionTitle, margin + 4, y + 6.5);
  };

  const ensurePageSpace = (currentY: number, minimumHeight: number) => {
    if (currentY + minimumHeight <= pageHeight - 24) {
      return currentY;
    }

    doc.addPage();
    return 20;
  };

  const contextLines = doc.splitTextToSize(
    `${contextLabel}: ${contextValue}`,
    pageWidth - (margin * 2) - 8,
  );
  const infoBoxHeight = Math.max(34, 24 + (contextLines.length * 5));

  doc.setFillColor(15, 76, 129);
  doc.rect(0, 0, pageWidth, 38, 'F');
  doc.setFillColor(246, 250, 255);
  doc.roundedRect(margin, 24, pageWidth - (margin * 2), infoBoxHeight, 4, 4, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text(title, margin, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(219, 234, 254);
  doc.text(organizationLabel, margin, 22);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(subtitle, margin + 4, 33);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(contextLines, margin + 4, 40);
  doc.text(`Emitido em: ${generatedAt}`, margin + 4, 41 + (contextLines.length * 5));

  const summaryCards = [
    {
      label: 'Pacientes',
      value: String(stats.totalPacientes),
      accent: [37, 99, 235],
      background: [239, 246, 255],
    },
    {
      label: 'Quilometragem',
      value: `${stats.totalKm.toFixed(1)} km`,
      accent: [5, 150, 105],
      background: [236, 253, 245],
    },
    {
      label: 'Cidades',
      value: String(stats.totalCidades),
      accent: [124, 58, 237],
      background: [245, 243, 255],
    },
    {
      label: 'Veículos',
      value: String(stats.totalVeiculos),
      accent: [234, 88, 12],
      background: [255, 247, 237],
    },
  ];

  let currentY = 24 + infoBoxHeight + 10;
  const cardGap = 6;
  const cardWidth = (pageWidth - (margin * 2) - (cardGap * 3)) / 4;

  summaryCards.forEach((card, index) => {
    const x = margin + (index * (cardWidth + cardGap));

    doc.setFillColor(card.background[0], card.background[1], card.background[2]);
    doc.roundedRect(x, currentY, cardWidth, 24, 4, 4, 'F');
    doc.setFillColor(card.accent[0], card.accent[1], card.accent[2]);
    doc.roundedRect(x, currentY, 4, 24, 2, 2, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(card.label, x + 8, currentY + 8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.text(card.value, x + 8, currentY + 17);
  });

  currentY += 32;
  addSectionTitle('Pacientes por município', currentY);
  currentY += 14;

  autoTable(doc, {
    startY: currentY,
    head: [['Município', 'Pacientes']],
    body: stats.cidadesDetalhes.map(([cidade, count]) => [cidade, String(count)]),
    theme: 'grid',
    headStyles: {
      fillColor: [37, 99, 235],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: 3,
      textColor: [31, 41, 55],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: {
      left: margin,
      right: margin,
    },
    columnStyles: {
      1: {
        halign: 'center',
        cellWidth: 34,
      },
    },
  });

  currentY = ((doc as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? currentY) + 10;
  currentY = ensurePageSpace(currentY, 40);
  addSectionTitle('Quilometragem por veículo', currentY);
  currentY += 14;

  autoTable(doc, {
    startY: currentY,
    head: [['Veículo', 'Placa', 'Viagens', 'KM']],
    body: stats.kmPorVeiculo.map(item => [
      item.veiculo,
      item.placa,
      String(item.viagens),
      `${item.km.toFixed(1)} km`,
    ]),
    theme: 'grid',
    headStyles: {
      fillColor: [5, 150, 105],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: 3,
      textColor: [31, 41, 55],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: {
      left: margin,
      right: margin,
    },
    columnStyles: {
      2: { halign: 'center', cellWidth: 24 },
      3: { halign: 'right', cellWidth: 28 },
    },
  });

  currentY = ((doc as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? currentY) + 10;
  currentY = ensurePageSpace(currentY, 40);
  addSectionTitle('Lançamentos do recorte', currentY);
  currentY += 14;

  autoTable(doc, {
    startY: currentY,
    head: [['Data', 'Paciente', 'Destino', 'Motorista', 'Veículo', 'KM']],
    body: travels.map(travel => [
      format(parseISO(travel.data), 'dd/MM/yyyy'),
      travel.paciente,
      travel.cidadeDestino,
      travel.motorista,
      `${travel.veiculo} - ${travel.placa}`,
      `${travel.kmPercorridos.toFixed(1)} km`,
    ]),
    theme: 'grid',
    headStyles: {
      fillColor: [15, 76, 129],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 3,
      textColor: [31, 41, 55],
      overflow: 'linebreak',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: {
      left: margin,
      right: margin,
    },
    columnStyles: {
      0: { cellWidth: 22 },
      5: { halign: 'right', cellWidth: 24 },
    },
  });

  const totalPages = doc.getNumberOfPages();

  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`Emitido em ${generatedAt}`, margin, pageHeight - 9);
    doc.text(`Página ${page} de ${totalPages}`, pageWidth - margin, pageHeight - 9, {
      align: 'right',
    });
  }

  doc.save(`${fileNamePrefix}-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
}
