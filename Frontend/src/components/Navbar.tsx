import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import WeatherStrip from './WeatherStrip';
import { useAuth } from '../auth/useAuth';

const navItems = [
  { to: '/', label: 'Painel' },
  { to: '/clientes', label: 'Clientes' },
  { to: '/veiculos', label: 'Veículos' },
  { to: '/ordens-servico', label: 'Ordens de serviço' },
  { to: '/calendario', label: 'Calendário' },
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
      <NavLink to="/" aria-label="Oficina Pro" className="brand" onClick={closeMenu}>
        <img className="brand-mark" src={`${import.meta.env.BASE_URL}oficina-pro.svg`} width="40" height="40" alt="" />
        <span>Oficina Pro</span>
      </NavLink>
      <WeatherStrip />

      <button
        className="menu-toggle"
        type="button"
        aria-label="Abrir menu de navegação"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span />
        <span />
        <span />
      </button>

      <nav className={`nav-links ${open ? 'is-open' : ''}`} aria-label="Navegação principal">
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
