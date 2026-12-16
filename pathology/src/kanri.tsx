import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { useSave } from './lib/store'
import { GlossProvider } from './lib/Gloss'
import Kanri from "./screens/Kanri"

function App() {
  const store = useSave()
  return (
    <GlossProvider>
      <div className="mx-auto h-full max-w-md overflow-hidden">
        <Kanri store={store} />
      </div>
    </GlossProvider>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
