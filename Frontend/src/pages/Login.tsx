import { useState, type FormEvent } from 'react';
import FormField from '../components/FormField';
import { useAuth } from '../auth/useAuth';

export default function Login() {
  const { signIn, error: sessionError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : 'Nao foi possivel entrar.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="content-panel auth-panel">
        <p className="eyebrow">Oficina Pro</p>
        <h1>Acesso da equipe</h1>
        <p>Entre com a conta interna criada no Supabase Auth.</p>
        {sessionError && <div className="feedback error" role="alert">{sessionError}</div>}
        {error && <div className="feedback error" role="alert">{error}</div>}
        <form className="form-grid auth-form" onSubmit={handleSubmit}>
          <FormField
            id="login-email"
            label="E-mail"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <FormField
            id="login-password"
            label="Senha"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <button className="button primary" type="submit" disabled={submitting}>
            {submitting ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </section>
    </main>
  );
}
