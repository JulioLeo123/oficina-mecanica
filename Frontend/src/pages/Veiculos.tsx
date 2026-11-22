import { useEffect, useMemo, useState, type FormEvent } from 'react';
import DataList, { type DataColumn } from '../components/DataList';
import FormField from '../components/FormField';
import Pagination from '../components/Pagination';
import SearchableSelect from '../components/SearchableSelect';
import SelectField from '../components/SelectField';
import {
  atualizarVeiculo,
  criarVeiculo,
  getClientes,
  getVeiculos,
  removerVeiculo,
} from '../services/api';
import { getModelosPorMarca, MARCAS_VEICULOS } from '../data/veiculosBrasil';
import type { Cliente, Feedback, Veiculo } from '../types';

const initialForm = {
  cliente_id: '',
  placa: '',
  marca: '',
  modelo: '',
  ano: '',
};

export default function Veiculos() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [outros, setOutros] = useState(false);
  const [editingId, setEditingId] = useState<string | number | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  async function loadData() {
    try {
      setLoading(true);
      const [clientesData, veiculosData] = await Promise.all([getClientes(), getVeiculos()]);
      setClientes(clientesData);
      setVeiculos(veiculosData);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao carregar veiculos.',
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(loadData);
  }, []);

  const clientesPorId = useMemo(
    () => new Map(clientes.map((cliente) => [String(cliente.id), cliente.nome])),
    [clientes],
  );
  const opcoesClientes = useMemo(
    () => clientes.map((cliente) => ({ value: String(cliente.id), label: cliente.nome })),
    [clientes],
  );
  const modelos = useMemo(() => getModelosPorMarca(form.marca), [form.marca]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.cliente_id) {
      setFeedback({ type: 'error', text: 'Selecione um cliente da lista.' });
      return;
    }

    try {
      setSaving(true);
      const payload = {
        ...form,
        placa: form.placa.toUpperCase(),
        ano: form.ano ? Number(form.ano) : null,
      };
      if (editingId === null) await criarVeiculo(payload);
      else await atualizarVeiculo(editingId, payload);
      setForm(initialForm);
      setOutros(false);
      setEditingId(null);
      setPage(1);
      setFeedback({
        type: 'success',
        text: editingId === null ? 'Veiculo cadastrado com sucesso.' : 'Veiculo atualizado com sucesso.',
      });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao cadastrar veiculo.',
      });
    } finally {
      setSaving(false);
    }
  }

  function startEditing(veiculo: Veiculo) {
    const models = getModelosPorMarca(veiculo.marca);
    setEditingId(veiculo.id);
    setOutros(!MARCAS_VEICULOS.includes(veiculo.marca) || !models.includes(veiculo.modelo));
    setForm({
      cliente_id: String(veiculo.cliente_id),
      placa: veiculo.placa,
      marca: veiculo.marca,
      modelo: veiculo.modelo,
      ano: veiculo.ano ? String(veiculo.ano) : '',
    });
  }

  async function deleteVehicle(veiculo: Veiculo) {
    if (!window.confirm(`Remover o veiculo ${veiculo.placa}? Ordens de servico vinculadas podem impedir a remocao.`)) return;
    try {
      await removerVeiculo(veiculo.id);
      setFeedback({ type: 'success', text: 'Veiculo removido com sucesso.' });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao remover veiculo.',
      });
    }
  }

  const columns: DataColumn<Veiculo>[] = [
    { key: 'placa', header: 'Placa', render: (veiculo) => <strong>{veiculo.placa}</strong> },
    {
      key: 'modelo',
      header: 'Veiculo',
      render: (veiculo) => `${veiculo.marca} ${veiculo.modelo}`,
    },
    { key: 'ano', header: 'Ano', render: (veiculo) => veiculo.ano || 'Nao informado' },
    {
      key: 'cliente',
      header: 'Cliente',
      render: (veiculo) => clientesPorId.get(String(veiculo.cliente_id)) ?? 'Nao localizado',
    },
    {
      key: 'acoes',
      header: 'Acoes',
      render: (veiculo) => (
        <div className="table-actions">
          <button type="button" className="button secondary" onClick={() => startEditing(veiculo)}>
            Editar
          </button>
          <button type="button" className="button secondary" onClick={() => void deleteVehicle(veiculo)}>
            Remover
          </button>
        </div>
      ),
    },
  ];
  const currentPage = Math.min(page, Math.max(1, Math.ceil(veiculos.length / 20)));
  const paginatedVeiculos = veiculos.slice((currentPage - 1) * 20, currentPage * 20);

  return (
    <div className="page">
      <section className="page-header">
        <p className="eyebrow">Frota atendida</p>
        <h1>Veiculos</h1>
        <p>Vincule cada veiculo ao cliente responsavel antes de abrir uma ordem de servico.</p>
      </section>

      {feedback && <div className={`feedback ${feedback.type}`}>{feedback.text}</div>}

      <section className="content-panel">
        <div className="section-heading">
          <div>
            <h2>{editingId === null ? 'Novo veiculo' : 'Editar veiculo'}</h2>
            <p>Cadastre um novo veiculo.</p>
          </div>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          <SearchableSelect
            id="veiculo-cliente"
            label="Cliente"
            value={form.cliente_id}
            options={opcoesClientes}
            onChange={(cliente_id) => setForm((current) => ({ ...current, cliente_id }))}
            required
            placeholder="Pesquise pelo nome do cliente"
          />
          <FormField
            id="veiculo-placa"
            label="Placa"
            value={form.placa}
            onChange={(event) => setForm((current) => ({ ...current, placa: event.target.value }))}
            required
          />
          {outros ? (
            <>
              <FormField
                id="veiculo-marca"
                label="Marca"
                value={form.marca}
                onChange={(event) => setForm((current) => ({ ...current, marca: event.target.value }))}
                required
              />
              <FormField
                id="veiculo-modelo"
                label="Modelo"
                value={form.modelo}
                onChange={(event) => setForm((current) => ({ ...current, modelo: event.target.value }))}
                required
              />
            </>
          ) : (
            <>
              <SelectField
                id="veiculo-marca"
                label="Marca"
                value={form.marca}
                onChange={(event) =>
                  setForm((current) => ({ ...current, marca: event.target.value, modelo: '' }))
                }
                required
              >
                <option value="">Selecione a marca</option>
                {MARCAS_VEICULOS.map((marca) => (
                  <option key={marca} value={marca}>{marca}</option>
                ))}
              </SelectField>
              <SelectField
                id="veiculo-modelo"
                label="Modelo"
                value={form.modelo}
                onChange={(event) => setForm((current) => ({ ...current, modelo: event.target.value }))}
                required
                disabled={!form.marca}
              >
                <option value="">Selecione o modelo</option>
                {modelos.map((modelo) => (
                  <option key={modelo} value={modelo}>{modelo}</option>
                ))}
              </SelectField>
            </>
          )}
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={outros}
              onChange={(event) => {
                setOutros(event.target.checked);
                setForm((current) => ({ ...current, marca: '', modelo: '' }));
              }}
            />
            Outros (marca/modelo nao listado)
          </label>
          <FormField
            id="veiculo-ano"
            label="Ano"
            type="number"
            min="1886"
            max={new Date().getFullYear() + 1}
            value={form.ano}
            onChange={(event) => setForm((current) => ({ ...current, ano: event.target.value }))}
          />
          <button className="button primary" type="submit" disabled={saving || clientes.length === 0}>
            {saving ? 'Salvando...' : editingId === null ? 'Cadastrar veiculo' : 'Salvar alteracoes'}
          </button>
          {editingId !== null && (
            <button
              className="button secondary"
              type="button"
              onClick={() => { setEditingId(null); setForm(initialForm); setOutros(false); }}
            >
              Cancelar edicao
            </button>
          )}
        </form>
      </section>

      <section className="content-panel">
        <div className="section-heading">
          <div>
            <h2>Veiculos cadastrados</h2>
          </div>
          <span className="panel-count">{veiculos.length} registros</span>
        </div>
        <DataList
          columns={columns}
          data={paginatedVeiculos}
          getKey={(veiculo) => veiculo.id}
          emptyMessage="Nenhum veiculo cadastrado ainda."
          loading={loading}
        />
        {!loading && (
          <Pagination page={currentPage} totalItems={veiculos.length} onPageChange={setPage} />
        )}
      </section>
    </div>
  );
}
