import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './lib/variant';
import App from './App';
import './styles/tokens.css';
import './styles/base.css';
import './styles/header.css';
import './styles/hero.css';
import './styles/dvd.css';
import './styles/sections.css';
import './styles/notebook.css';
import './styles/desk.css';
import './styles/shelf.css';
import './styles/case.css';
import './styles/darioflix.css';
import './styles/stage.css';
import './styles/flow.css';
import './styles/cue.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
