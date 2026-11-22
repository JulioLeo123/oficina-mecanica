import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import FormField from '../components/FormField';
import {
  getOrcamentoPublico,
  responderOrcamentoPublico,
} from '../services/api';
import type { OrcamentoParaAprovacao } from '../types';

function currency(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function CustomerApproval() {
  const { token = '' } = useParams();
  const [orcamento, setOrcamento] = useState<OrcamentoParaAprovacao | null>(null);
  const [comentario, setComentario] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    void getOrcamentoPublico(token).then((result) => {
      if (active) setOrcamento(result);
    }).catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : 'Link invalido ou expirado.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [token]);

  async function submit(decision: 'aprovada' | 'nao_aprovada') {
    setSubmitting(true);
    setError('');
    try {
      await responderOrcamentoPublico(token, decision, comentario);
      setOrcamento(null);
      setFeedback(decision === 'aprovada'
        ? 'Orcamento aprovado. A oficina recebeu sua resposta.'
        : 'Orcamento recusado. A oficina recebeu sua resposta.');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Nao foi possivel registrar a resposta.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="content-panel approval-panel">
        <p className="eyebrow">Oficina Pro</p>
        <h1>Aprovacao de orcamento</h1>
        {loading ? (
          <div className="state-box">Carregando orcamento...</div>
        ) : feedback ? (
          <div className="feedback success" role="status">{feedback}</div>
        ) : error ? (
          <div className="feedback error" role="alert">{error}</div>
        ) : orcamento ? (
          <>
            <p>Cliente: <strong>{orcamento.clientes?.nome ?? 'Cliente'}</strong></p>
            <p>Veiculo: <strong>{orcamento.veiculos?.marca ?? ''} {orcamento.veiculos?.modelo ?? ''} · {orcamento.veiculos?.placa ?? 'Sem placa'}</strong></p>
            {orcamento.pacote_nome && <p>Pacote: <strong>{orcamento.pacote_nome}</strong></p>}
            {orcamento.descricao && <p>Servico: {orcamento.descricao}</p>}
            <p>Estimativa de tempo: <strong>{orcamento.tempo_estimado_horas ?? 'A combinar'}{orcamento.tempo_estimado_horas ? ' horas' : ''}</strong></p>
            <p className="approval-price">{currency(orcamento.valor_estimado)}</p>
            <p>Este link expira em {new Date(orcamento.aprovacao_expira_em).toLocaleString('pt-BR')}.</p>
            <form className="form-grid auth-form" onSubmit={(event) => event.preventDefault()}>
              <FormField
                id="approval-comment"
                label="Comentario (opcional)"
                textarea
                value={comentario}
                onChange={(event) => setComentario(event.target.value)}
              />
              {error && <div className="feedback error" role="alert">{error}</div>}
              <div className="table-actions">
                <button
                  className="button primary"
                  type="button"
                  disabled={submitting}
                  onClick={() => { void submit('aprovada'); }}
                >
                  Aprovar orcamento
                </button>
                <button
                  className="button secondary"
                  type="button"
                  disabled={submitting}
                  onClick={() => { void submit('nao_aprovada'); }}
                >
                  Recusar
                </button>
              </div>
            </form>
          </>
        ) : null}
      </section>
    </main>
  );
}
