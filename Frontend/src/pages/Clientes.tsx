import WorkspaceBanner from '../components/WorkspaceBanner';
import { useEffect, useState, type FormEvent } from 'react';
import type { DataColumn } from '../components/DataList';
import DirectoryList from '../components/DirectoryList';
import { registrationDateColumn } from '../utils/registrationDate';
import FormField from '../components/FormField';
import { atualizarCliente, criarCliente, getClientes, removerCliente } from '../services/api';
import type { Cliente, Feedback } from '../types';

const initialForm = {
  nome: '',
  telefone: '',
  email: '',
};

export default function Clientes() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [showForm, setShowForm] = useState(false);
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
      setShowForm(false);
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
    setShowForm(true);
    window.scrollTo({ top: 0 });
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
    { key: 'nome', header: 'Nome', sortValue: cliente => cliente.nome, render: (cliente) => <strong>{cliente.nome}</strong> },
    { key: 'telefone', header: 'Telefone', sortValue: cliente => cliente.telefone.replace(/\D/g, ''), render: (cliente) => cliente.telefone },
    { key: 'email', header: 'E-mail', sortValue: cliente => cliente.email || null, render: (cliente) => cliente.email || 'Não informado' },
    registrationDateColumn,
    {
      key: 'acoes',
      header: 'Ações',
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
  return (
    <div className="page directory-page">
      <WorkspaceBanner section="Cadastro e relacionamento" title="Clientes">
        <button type="button" className="button banner-action" disabled={saving} aria-expanded={showForm}
          onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Fechar formulário' : editingId !== null ? 'Continuar edição' : '+ Novo cliente'}
        </button>
      </WorkspaceBanner>

      {feedback && <div role="status" className={`feedback ${feedback.type}`}>{feedback.text}</div>}

      {showForm && <section className="content-panel">
        <div className="section-heading">
          <div>
            <h2>{editingId === null ? 'Novo cliente' : 'Editar cliente'}</h2>
            <p>Nome e telefone são obrigatórios.</p>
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
            {saving ? 'Salvando...' : editingId === null ? 'Cadastrar cliente' : 'Salvar alterações'}
          </button>
          {editingId !== null && (
            <button
              className="button secondary"
              type="button"
              onClick={() => { setShowForm(false); setEditingId(null); setForm(initialForm); }}
            >
              Cancelar edição
            </button>
          )}
        </form>
      </section>}

      <DirectoryList title="Clientes cadastrados" columns={columns} data={clientes}
        emptyMessage="Nenhum cliente cadastrado ainda." loading={loading} page={page} onPageChange={setPage} />
    </div>
  );
}
