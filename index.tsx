import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

const rootElement = document.getElementById('root');

if (!rootElement) {
  console.error("Critical: Could not find root element to mount to");
} else {
  try {
    const root = ReactDOM.createRoot(rootElement);
    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );
    console.log("Nexos System mounted successfully.");
  } catch (error) {
    console.error("Mounting error:", error);
    rootElement.innerHTML = '<div style="padding: 20px; color: red;">Erro crítico ao iniciar aplicação. Verifique o console.</div>';
  }
}