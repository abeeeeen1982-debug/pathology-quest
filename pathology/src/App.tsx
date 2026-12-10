import { useState } from 'react'
import { useSave } from './lib/store'
import type { QuizConfig, Summary } from './lib/types'
import Home from './screens/Home'
import Quiz from './screens/Quiz'
import Result from './screens/Result'
import Zukan from './screens/Zukan'
import SimpleText from './screens/SimpleText'
import Original from './screens/Original'
import Basics from './screens/Basics'
import { GlossProvider } from './lib/Gloss'
import NoteList from './lib/NoteList'

type Screen =
  | { name: 'home' }
  | { name: 'quiz'; cfg: QuizConfig; key: number }
  | { name: 'result'; summary: Summary }
  | { name: 'zukan' }
  | { name: 'map' }
  | { name: 'orig' }
  | { name: 'notes' }
  | { name: 'basic' }

export default function App() {
  const store = useSave()
  const [screen, setScreen] = useState<Screen>(location.hash === '#miss' ? { name: 'orig' } : { name: 'home' })

  const start = (cfg: QuizConfig) => setScreen({ name: 'quiz', cfg, key: Date.now() })

  return (
    <GlossProvider>
    <div className="mx-auto h-full max-w-md overflow-hidden">
      {screen.name === 'home' && <Home store={store} onStart={start} onZukan={() => setScreen({ name: 'zukan' })} onMap={() => setScreen({ name: 'map' })} onOrig={() => setScreen({ name: 'orig' })} onNotes={() => setScreen({ name: 'notes' })} onBasic={() => setScreen({ name: 'basic' })} />}
      {screen.name === 'basic' && <Basics store={store} onBack={() => setScreen({ name: 'home' })} />}
      {screen.name === 'notes' && <NoteList subject="pathology" onBack={() => setScreen({ name: 'home' })} />}
      {screen.name === 'quiz' && (
        <Quiz
          key={screen.key}
          cfg={screen.cfg}
          store={store}
          onExit={() => setScreen({ name: 'home' })}
          onFinish={(summary) => setScreen({ name: 'result', summary })}
        />
      )}
      {screen.name === 'result' && (
        <Result
          summary={screen.summary}
          store={store}
          onHome={() => setScreen({ name: 'home' })}
          onRetry={() => start(screen.summary.cfg)}
          onStart={start}
        />
      )}
      {screen.name === 'orig' && <Original store={store} miss={location.hash === '#miss'} onBack={() => (location.hash === '#miss' ? (location.href = '../index.html') : setScreen({ name: 'home' }))} />}
      {screen.name === 'map' && <SimpleText onClose={() => setScreen({ name: 'home' })} />}
      {screen.name === 'zukan' && <Zukan store={store} onBack={() => setScreen({ name: 'home' })} />}
    </div>
    </GlossProvider>
  )
}
