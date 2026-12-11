import { useState } from 'react'
import { useSave } from './lib/store'
import type { QuizConfig, Summary } from './lib/types'
import Home from './screens/Home'
import Quiz from './screens/Quiz'
import Result from './screens/Result'
import SimpleText from './screens/SimpleText'
import Kouryaku from './screens/Kouryaku'
import Zukan, { type Tab as ZukanTab } from './screens/Zukan'
import Basics from './screens/Basics'
import { GlossProvider } from './lib/Gloss'
import NoteList from './lib/NoteList'

type Screen =
  | { name: 'home' }
  | { name: 'quiz'; cfg: QuizConfig; key: number }
  | { name: 'result'; summary: Summary }
  | { name: 'zukan'; tab?: ZukanTab }
  | { name: 'notes' }
  | { name: 'basic' }
  | { name: 'map' }
  | { name: 'kouryaku' }

export default function App() {
  const store = useSave()
  const [screen, setScreen] = useState<Screen>({ name: 'home' })

  const start = (cfg: QuizConfig) => setScreen({ name: 'quiz', cfg, key: Date.now() })

  return (
    <GlossProvider>
    <div className="mx-auto h-full max-w-md overflow-hidden">
      {screen.name === 'home' && <Home store={store} onStart={start} onZukan={(tab?: ZukanTab) => setScreen({ name: 'zukan', tab })} onMap={() => setScreen({ name: 'map' })} onKouryaku={() => setScreen({ name: 'kouryaku' })} onNotes={() => setScreen({ name: 'notes' })} onBasic={() => setScreen({ name: 'basic' })} />}
      {screen.name === 'basic' && <Basics store={store} onBack={() => setScreen({ name: 'home' })} />}
      {screen.name === 'notes' && <NoteList subject="rinsho" onBack={() => setScreen({ name: 'home' })} />}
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
      {screen.name === 'kouryaku' && <Kouryaku store={store} onBack={() => setScreen({ name: 'home' })} />}
      {screen.name === 'map' && <SimpleText onClose={() => setScreen({ name: 'home' })} onSolve={(ids, title) => start({ mode: 'revenge', title, ids })} />}
      {screen.name === 'zukan' && <Zukan store={store} initialTab={screen.tab} onBack={() => setScreen({ name: 'home' })} />}
    </div>
    </GlossProvider>
  )
}
