import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './auth/useAuth';
import Layout from './components/Layout';
import Clientes from './pages/Clientes';
import Calendario from './pages/Calendario';
import Dashboard from './pages/Dashboard';
import Financeiro from './pages/Financeiro';
import CustomerApproval from './pages/CustomerApproval';
import Login from './pages/Login';
import OrdensServico from './pages/OrdensServico';
import { supabase } from './services/supabase';
import Veiculos from './pages/Veiculos';

export default function App() {
  const location = useLocation();
  const { session, loading } = useAuth();

  if (location.pathname.startsWith('/aprovar/')) {
    return (
      <Routes>
        <Route path="/aprovar/:token" element={<CustomerApproval />} />
      </Routes>
    );
  }

  if (!supabase) {
    return (
      <main className="auth-page">
        <section className="content-panel auth-panel">
          <h1>Configuracao necessaria</h1>
          <p>Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY em Frontend/.env.local e reinicie o Vite.</p>
        </section>
      </main>
    );
  }

  if (loading) {
    return <main className="auth-page"><div className="state-box">Validando sessao...</div></main>;
  }

  if (!session) return <Login />;

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="/clientes" element={<Clientes />} />
        <Route path="/veiculos" element={<Veiculos />} />
        <Route path="/ordens-servico" element={<OrdensServico />} />
        <Route path="/calendario" element={<Calendario />} />
        <Route path="/financeiro" element={<Financeiro />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
