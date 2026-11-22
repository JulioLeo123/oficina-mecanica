import { useEffect, useState, type FormEvent } from 'react';
import DataList, { type DataColumn } from '../components/DataList';
import FormField from '../components/FormField';
import Pagination from '../components/Pagination';
import { atualizarCliente, criarCliente, getClientes, removerCliente } from '../services/api';
import type { Cliente, Feedback } from '../types';

const initialForm = {
  nome: '',
  telefone: '',
  email: '',
};

export default function Clientes() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [editingId, setEditingId] = useState<string | number | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  async function loadClientes() {
    try {
      setLoading(true);
      setClientes(await getClientes());
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao carregar clientes.',
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(loadClientes);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setSaving(true);
      const payload = { ...form, email: form.email || null };
      if (editingId === null) await criarCliente(payload);
      else await atualizarCliente(editingId, payload);
      setForm(initialForm);
      setEditingId(null);
      setPage(1);
      setFeedback({
        type: 'success',
        text: editingId === null ? 'Cliente cadastrado com sucesso.' : 'Cliente atualizado com sucesso.',
      });
      await loadClientes();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao cadastrar cliente.',
      });
    } finally {
      setSaving(false);
    }
  }

  function startEditing(cliente: Cliente) {
    setEditingId(cliente.id);
    setForm({
      nome: cliente.nome,
      telefone: cliente.telefone,
      email: cliente.email ?? '',
    });
  }

  async function deleteClient(cliente: Cliente) {
    if (!window.confirm(`Remover o cliente "${cliente.nome}"? Veiculos associados tambem serao excluidos.`)) return;
    try {
      await removerCliente(cliente.id);
      setFeedback({ type: 'success', text: 'Cliente removido com sucesso.' });
      await loadClientes();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao remover cliente.',
      });
    }
  }

  const columns: DataColumn<Cliente>[] = [
    { key: 'nome', header: 'Nome', render: (cliente) => <strong>{cliente.nome}</strong> },
    { key: 'telefone', header: 'Telefone', render: (cliente) => cliente.telefone },
    { key: 'email', header: 'E-mail', render: (cliente) => cliente.email || 'Nao informado' },
    {
      key: 'acoes',
      header: 'Acoes',
      render: (cliente) => (
        <div className="table-actions">
          <button type="button" className="button secondary" onClick={() => startEditing(cliente)}>
            Editar
          </button>
          <button type="button" className="button secondary" onClick={() => void deleteClient(cliente)}>
            Remover
          </button>
        </div>
      ),
    },
  ];
  const currentPage = Math.min(page, Math.max(1, Math.ceil(clientes.length / 20)));
  const paginatedClientes = clientes.slice((currentPage - 1) * 20, currentPage * 20);

  return (
    <div className="page">
      <section className="page-header">
        <p className="eyebrow">Cadastro e relacionamento</p>
        <h1>Clientes</h1>
        <p>Registre os proprietarios e mantenha os contatos disponiveis para novas OS.</p>
      </section>

      {feedback && <div className={`feedback ${feedback.type}`}>{feedback.text}</div>}

      <section className="content-panel">
        <div className="section-heading">
          <div>
            <h2>{editingId === null ? 'Novo cliente' : 'Editar cliente'}</h2>
            <p>Nome e telefone sao obrigatorios para manter o contrato da API.</p>
          </div>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          <FormField
            id="cliente-nome"
            label="Nome"
            value={form.nome}
            onChange={(event) => setForm((current) => ({ ...current, nome: event.target.value }))}
            required
          />
          <FormField
            id="cliente-telefone"
            label="Telefone"
            value={form.telefone}
            onChange={(event) =>
              setForm((current) => ({ ...current, telefone: event.target.value }))
            }
            required
          />
          <FormField
            id="cliente-email"
            label="E-mail"
            type="email"
            value={form.email}
            onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
          />
          <button className="button primary" type="submit" disabled={saving}>
            {saving ? 'Salvando...' : editingId === null ? 'Cadastrar cliente' : 'Salvar alteracoes'}
          </button>
          {editingId !== null && (
            <button
              className="button secondary"
              type="button"
              onClick={() => { setEditingId(null); setForm(initialForm); }}
            >
              Cancelar edicao
            </button>
          )}
        </form>
      </section>

      <section className="content-panel">
        <div className="section-heading">
          <div>
            <h2>Clientes cadastrados</h2>
          </div>
          <span className="panel-count">{clientes.length} registros</span>
        </div>
        <DataList
          columns={columns}
          data={paginatedClientes}
          getKey={(cliente) => cliente.id}
          emptyMessage="Nenhum cliente cadastrado ainda."
          loading={loading}
        />
        {!loading && (
          <Pagination page={currentPage} totalItems={clientes.length} onPageChange={setPage} />
        )}
      </section>
    </div>
  );
}
