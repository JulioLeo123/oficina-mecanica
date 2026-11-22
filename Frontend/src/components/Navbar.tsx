import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';

const navItems = [
  { to: '/', label: 'Dashboard' },
  { to: '/clientes', label: 'Clientes' },
  { to: '/veiculos', label: 'Veiculos' },
  { to: '/ordens-servico', label: 'Ordens de Servico' },
  { to: '/calendario', label: 'Calendario' },
  { to: '/financeiro', label: 'Financeiro' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [signOutError, setSignOutError] = useState('');
  const { signOut, session } = useAuth();

  function closeMenu() {
    setOpen(false);
  }

  async function handleSignOut() {
    try {
      setSignOutError('');
      await signOut();
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : 'Nao foi possivel encerrar a sessao.');
    }
  }

  return (
    <header className="navbar">
      <NavLink to="/" className="brand" onClick={closeMenu}>
        <span className="brand-mark">OP</span>
        <span>Oficina Pro</span>
      </NavLink>

      <button
        className="menu-toggle"
        type="button"
        aria-label="Abrir menu de navegacao"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span />
        <span />
        <span />
      </button>

      <nav className={`nav-links ${open ? 'is-open' : ''}`} aria-label="Navegacao principal">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeMenu}
          >
            {item.label}
          </NavLink>
        ))}
        {session?.user.email && <span className="nav-user">{session.user.email}</span>}
        <button className="nav-link nav-logout" type="button" onClick={() => void handleSignOut()}>
          Sair
        </button>
      </nav>
      {signOutError && <span className="nav-error" role="alert">{signOutError}</span>}
    </header>
  );
}
