import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { AuthProvider } from './Middleware/Auth.jsx';
import { initSecureTokenStorage } from './utils/secureTokenStorage.js';

initSecureTokenStorage({
  adminTokenKey: import.meta.env.VITE_AdminTOKEN_NAME || 'savoryopsadmin_token',
  backendUrl: import.meta.env.VITE_BACKEND_URL || '',
});

createRoot(document.getElementById('root')).render(
  <AuthProvider>
    <StrictMode>
      <App />
    </StrictMode>
  </AuthProvider>,
);