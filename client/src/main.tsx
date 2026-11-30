import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ClerkProvider } from '@clerk/react'
import './index.css'
import App from './App.tsx'
import { ClerkApiBridge } from './components/ClerkApiBridge.tsx'

const root = createRoot(document.getElementById('root')!)
const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY

root.render(
  <StrictMode>
    {!publishableKey ? (
      <p className="configuration-error">Set VITE_CLERK_PUBLISHABLE_KEY in client/.env and restart the client.</p>
    ) : (
      <ClerkProvider publishableKey={publishableKey}>
        <ClerkApiBridge>
          <App />
        </ClerkApiBridge>
      </ClerkProvider>
    )}
  </StrictMode>,
)
