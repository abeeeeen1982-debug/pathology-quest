import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { useSave } from './lib/store'
import { GlossProvider } from './lib/Gloss'
import Original from './screens/Original'

function Miss() {
  const store = useSave()
  return (
    <GlossProvider>
      <div className="mx-auto h-full max-w-md overflow-hidden">
        <Original store={store} miss onBack={() => (location.href = '../index.html')} />
      </div>
    </GlossProvider>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Miss />
  </StrictMode>,
)
