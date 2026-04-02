import { useEffect, useState } from 'react';
import type { Travel } from './Dashboard';
import { X } from 'lucide-react';

type TravelFormData = {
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

interface TravelFormProps {
  onSubmit: (travel: Omit<Travel, 'id'>) => Promise<void> | void;
  onCancel: () => void;
  isSubmitting?: boolean;
  initialValues?: Travel | null;
  onDirtyChange?: (isDirty: boolean) => void;
}

const emptyForm: TravelFormData = {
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

function getFormData(travel?: Travel | null): TravelFormData {
  if (!travel) {
    return { ...emptyForm };
  }

  return {
    data: travel.data,
    paciente: travel.paciente,
    horarioConsulta: travel.horarioConsulta,
    localEspera: travel.localEspera,
    cidadeDestino: travel.cidadeDestino,
    horarioSaida: travel.horarioSaida,
    motorista: travel.motorista,
    veiculo: travel.veiculo,
    placa: travel.placa,
    kmPercorridos: String(travel.kmPercorridos),
  };
}

function isDirtyForm(formData: TravelFormData, initialValues?: Travel | null) {
  const initialFormData = getFormData(initialValues);

  return Object.entries(formData).some(([key, value]) => {
    return value !== initialFormData[key as keyof TravelFormData];
  });
}

export function TravelForm({
  onSubmit,
  onCancel,
  isSubmitting = false,
  initialValues = null,
  onDirtyChange,
}: TravelFormProps) {
  const [formData, setFormData] = useState<TravelFormData>(() => getFormData(initialValues));
  const [error, setError] = useState<string | null>(null);
  const isEditing = Boolean(initialValues);

  useEffect(() => {
    setFormData(getFormData(initialValues));
    setError(null);
  }, [initialValues]);

  useEffect(() => {
    onDirtyChange?.(isDirtyForm(formData, initialValues));
  }, [formData, initialValues, onDirtyChange]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setError(null);
      await onSubmit({
        ...formData,
        kmPercorridos: Number(formData.kmPercorridos),
      });
      if (!isEditing) {
        setFormData({ ...emptyForm });
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Nao foi possivel salvar.');
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  return (
    <div className="executive-surface-strong p-6 sm:p-8">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <span className="executive-kicker-light">
            {isEditing ? 'Edição em andamento' : 'Novo cadastro'}
          </span>
          <h3 className="mt-3 text-2xl text-slate-950">
            {isEditing ? 'Editar lançamento de transporte' : 'Cadastrar lançamento de transporte'}
          </h3>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Preencha os dados operacionais da viagem para manter a base administrativa atualizada.
          </p>
        </div>

        <button
          onClick={onCancel}
          disabled={isSubmitting}
          className="executive-icon-button shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {error && (
          <div className="md:col-span-2 rounded-[22px] border border-red-200 bg-red-50/90 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="data" className="executive-label">
            Data
          </label>
          <input
            id="data"
            name="data"
            type="date"
            value={formData.data}
            onChange={handleChange}
            required
            className="executive-input"
          />
        </div>

        <div>
          <label htmlFor="paciente" className="executive-label">
            Paciente
          </label>
          <input
            id="paciente"
            name="paciente"
            type="text"
            value={formData.paciente}
            onChange={handleChange}
            required
            className="executive-input"
          />
        </div>

        <div>
          <label htmlFor="horarioConsulta" className="executive-label">
            Horário da Consulta
          </label>
          <input
            id="horarioConsulta"
            name="horarioConsulta"
            type="time"
            value={formData.horarioConsulta}
            onChange={handleChange}
            required
            className="executive-input"
          />
        </div>

        <div>
          <label htmlFor="localEspera" className="executive-label">
            Local de Espera
          </label>
          <input
            id="localEspera"
            name="localEspera"
            type="text"
            value={formData.localEspera}
            onChange={handleChange}
            required
            className="executive-input"
          />
        </div>

        <div>
          <label htmlFor="cidadeDestino" className="executive-label">
            Cidade Destino
          </label>
          <input
            id="cidadeDestino"
            name="cidadeDestino"
            type="text"
            value={formData.cidadeDestino}
            onChange={handleChange}
            required
            className="executive-input"
          />
        </div>

        <div>
          <label htmlFor="horarioSaida" className="executive-label">
            Horário de Saída
          </label>
          <input
            id="horarioSaida"
            name="horarioSaida"
            type="time"
            value={formData.horarioSaida}
            onChange={handleChange}
            required
            className="executive-input"
          />
        </div>

        <div>
          <label htmlFor="motorista" className="executive-label">
            Motorista
          </label>
          <input
            id="motorista"
            name="motorista"
            type="text"
            value={formData.motorista}
            onChange={handleChange}
            required
            className="executive-input"
          />
        </div>

        <div>
          <label htmlFor="veiculo" className="executive-label">
            Veículo
          </label>
          <input
            id="veiculo"
            name="veiculo"
            type="text"
            value={formData.veiculo}
            onChange={handleChange}
            required
            className="executive-input"
          />
        </div>

        <div>
          <label htmlFor="placa" className="executive-label">
            Placa
          </label>
          <input
            id="placa"
            name="placa"
            type="text"
            value={formData.placa}
            onChange={handleChange}
            required
            className="executive-input"
          />
        </div>

        <div>
          <label htmlFor="kmPercorridos" className="executive-label">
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
            className="executive-input"
          />
        </div>

        <div className="md:col-span-2 mt-2 flex flex-col gap-3 border-t border-slate-200/80 pt-6 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="executive-button-secondary"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="executive-button-primary"
          >
            {isSubmitting ? 'Salvando...' : isEditing ? 'Salvar Alterações' : 'Salvar Lançamento'}
          </button>
        </div>
      </form>
    </div>
  );
}
