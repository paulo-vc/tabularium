import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ObsWindow } from './components/obs/ObsWindow';
import './index.css';

// Página à parte de propósito: não abre o banco, a sessão nem os amigos uma segunda vez.
const root = document.getElementById('root');
if (!root) throw new Error('Elemento #root não encontrado');

createRoot(root).render(
  <StrictMode>
    <ObsWindow />
  </StrictMode>,
);
