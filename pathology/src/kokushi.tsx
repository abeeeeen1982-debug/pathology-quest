import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { useSave } from './lib/store'
import { GlossProvider } from './lib/Gloss'
import Kokushi from './screens/Kokushi'

function App() {
  const store = useSave()
  return (
    <GlossProvider>
      <div className="mx-auto h-full max-w-md overflow-hidden">
        <Kokushi store={store} onBack={() => (location.href = '../index.html')} />
      </div>
    </GlossProvider>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
