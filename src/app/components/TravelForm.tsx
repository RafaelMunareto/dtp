import { useState } from 'react';
import { Travel } from './Dashboard';
import { X } from 'lucide-react';

interface TravelFormProps {
  onSubmit: (travel: Omit<Travel, 'id'>) => void;
  onCancel: () => void;
}

export function TravelForm({ onSubmit, onCancel }: TravelFormProps) {
  const [formData, setFormData] = useState({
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
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      kmPercorridos: Number(formData.kmPercorridos),
    });
    setFormData({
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
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
      <div className="flex items-center justify-between mb-4">
        <h3>Novo Lançamento de Transporte</h3>
        <button
          onClick={onCancel}
          className="text-gray-500 hover:text-gray-700"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="data" className="block text-sm mb-1">
            Data
          </label>
          <input
            id="data"
            name="data"
            type="date"
            value={formData.data}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="paciente" className="block text-sm mb-1">
            Paciente
          </label>
          <input
            id="paciente"
            name="paciente"
            type="text"
            value={formData.paciente}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="horarioConsulta" className="block text-sm mb-1">
            Horário da Consulta
          </label>
          <input
            id="horarioConsulta"
            name="horarioConsulta"
            type="time"
            value={formData.horarioConsulta}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="localEspera" className="block text-sm mb-1">
            Local de Espera
          </label>
          <input
            id="localEspera"
            name="localEspera"
            type="text"
            value={formData.localEspera}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="cidadeDestino" className="block text-sm mb-1">
            Cidade Destino
          </label>
          <input
            id="cidadeDestino"
            name="cidadeDestino"
            type="text"
            value={formData.cidadeDestino}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="horarioSaida" className="block text-sm mb-1">
            Horário de Saída
          </label>
          <input
            id="horarioSaida"
            name="horarioSaida"
            type="time"
            value={formData.horarioSaida}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="motorista" className="block text-sm mb-1">
            Motorista
          </label>
          <input
            id="motorista"
            name="motorista"
            type="text"
            value={formData.motorista}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="veiculo" className="block text-sm mb-1">
            Veículo
          </label>
          <input
            id="veiculo"
            name="veiculo"
            type="text"
            value={formData.veiculo}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="placa" className="block text-sm mb-1">
            Placa
          </label>
          <input
            id="placa"
            name="placa"
            type="text"
            value={formData.placa}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="kmPercorridos" className="block text-sm mb-1">
            KM Percorridos
          </label>
          <input
            id="kmPercorridos"
            name="kmPercorridos"
            type="number"
            value={formData.kmPercorridos}
            onChange={handleChange}
            required
            min="0"
            step="0.1"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="md:col-span-2 flex gap-3 justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Salvar Lançamento
          </button>
        </div>
      </form>
    </div>
  );
}
