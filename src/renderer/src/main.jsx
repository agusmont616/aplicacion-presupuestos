import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { ProveedorAvisos } from './components/Aviso.jsx'
import './styles/tokens.css'
import './styles/global.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ProveedorAvisos>
      <App />
    </ProveedorAvisos>
  </React.StrictMode>
)
