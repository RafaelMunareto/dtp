import { useState, useEffect } from 'react';
import { LogOut, Plus } from 'lucide-react';
import { TravelForm } from './TravelForm';
import { TravelTable } from './TravelTable';
import { Reports } from './Reports';

interface DashboardProps {
  onLogout: () => void;
}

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

const generateSampleData = (): Travel[] => {
  const cidades = [
    { nome: 'Santo Ângelo', count: 920, km: 45 },
    { nome: 'Ijuí', count: 230, km: 68 },
    { nome: 'Santa Rosa', count: 75, km: 82 },
    { nome: 'Giruá', count: 90, km: 35 },
    { nome: 'São Borja', count: 63, km: 95 },
    { nome: 'São Luiz Gonzaga', count: 10, km: 110 },
  ];

  const veiculos = [
    { veiculo: 'Van Sprinter', placa: 'ABC-1234' },
    { veiculo: 'Van Transit', placa: 'DEF-5678' },
    { veiculo: 'Ônibus Micro', placa: 'GHI-9012' },
  ];

  const motoristas = ['João Silva', 'Maria Santos', 'Pedro Oliveira', 'Ana Costa'];
  const locaisEspera = ['UBS Central', 'Hospital Municipal', 'Posto de Saúde Norte'];

  const travels: Travel[] = [];
  let id = 1000;

  cidades.forEach(cidade => {
    const numViagens = Math.ceil(cidade.count / 4);
    for (let i = 0; i < numViagens; i++) {
      const mes = Math.floor(Math.random() * 3) + 1;
      const dia = Math.floor(Math.random() * 28) + 1;
      const veiculo = veiculos[Math.floor(Math.random() * veiculos.length)];
      const motorista = motoristas[Math.floor(Math.random() * motoristas.length)];
      const localEspera = locaisEspera[Math.floor(Math.random() * locaisEspera.length)];

      travels.push({
        id: (id++).toString(),
        data: `2026-0${mes}-${dia.toString().padStart(2, '0')}`,
        paciente: `Paciente ${id}`,
        horarioConsulta: `${8 + Math.floor(Math.random() * 8)}:${['00', '30'][Math.floor(Math.random() * 2)]}`,
        localEspera,
        cidadeDestino: cidade.nome,
        horarioSaida: `${6 + Math.floor(Math.random() * 4)}:${['00', '30'][Math.floor(Math.random() * 2)]}`,
        motorista,
        veiculo: veiculo.veiculo,
        placa: veiculo.placa,
        kmPercorridos: cidade.km * 2,
      });
    }
  });

  return travels;
};

export function Dashboard({ onLogout }: DashboardProps) {
  const [travels, setTravels] = useState<Travel[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [activeTab, setActiveTab] = useState<'lancamentos' | 'relatorios'>('lancamentos');

  useEffect(() => {
    const stored = localStorage.getItem('travels');
    if (stored) {
      setTravels(JSON.parse(stored));
    } else {
      const sampleData = generateSampleData();
      setTravels(sampleData);
      localStorage.setItem('travels', JSON.stringify(sampleData));
    }
  }, []);

  const handleAddTravel = (travel: Omit<Travel, 'id'>) => {
    const newTravel: Travel = {
      ...travel,
      id: Date.now().toString(),
    };
    const updated = [...travels, newTravel];
    setTravels(updated);
    localStorage.setItem('travels', JSON.stringify(updated));
    setShowForm(false);
  };

  const handleDeleteTravel = (id: string) => {
    const updated = travels.filter(t => t.id !== id);
    setTravels(updated);
    localStorage.setItem('travels', JSON.stringify(updated));
  };

  return (
    <div className="size-full flex flex-col">
      {/* Header */}
      <header className="bg-blue-600 text-white p-4 shadow-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1>Sistema de Transporte de Pacientes</h1>
            <p className="text-sm text-blue-100">Prefeitura Municipal</p>
          </div>
          <button
            onClick={onLogout}
            className="flex items-center gap-2 bg-blue-700 hover:bg-blue-800 px-4 py-2 rounded-md transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sair
          </button>
        </div>
      </header>

      {/* Tabs */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex gap-4">
            <button
              onClick={() => setActiveTab('lancamentos')}
              className={`px-4 py-3 border-b-2 transition-colors ${
                activeTab === 'lancamentos'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Lançamentos
            </button>
            <button
              onClick={() => setActiveTab('relatorios')}
              className={`px-4 py-3 border-b-2 transition-colors ${
                activeTab === 'relatorios'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Relatórios
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-7xl mx-auto p-4">
          {activeTab === 'lancamentos' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2>Registros de Transporte</h2>
                <button
                  onClick={() => setShowForm(!showForm)}
                  className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Novo Lançamento
                </button>
              </div>

              {showForm && (
                <TravelForm
                  onSubmit={handleAddTravel}
                  onCancel={() => setShowForm(false)}
                />
              )}

              <TravelTable travels={travels} onDelete={handleDeleteTravel} />
            </div>
          ) : (
            <Reports travels={travels} />
          )}
        </div>
      </main>
    </div>
  );
}
