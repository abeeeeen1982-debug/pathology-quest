import { useState } from 'react'
import { useSave } from './lib/store'
import type { QuizConfig, Summary } from './lib/types'
import Home from './screens/Home'
import Quiz from './screens/Quiz'
import Result from './screens/Result'
import SimpleText from './screens/SimpleText'
import Kouryaku from './screens/Kouryaku'
import Kakomon from './screens/Kakomon'
import Goro from './screens/Goro'
import KokushiMini from './screens/KokushiMini'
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
  | { name: 'kakomon'; nos?: number[]; key?: number }
  | { name: 'goro' }
  | { name: 'kq'; ids: number[]; title: string }
  | { name: 'tk'; ids: number[]; title: string }

export default function App() {
  const store = useSave()
  const [screen, setScreen] = useState<Screen>({ name: 'home' })

  const start = (cfg: QuizConfig) => setScreen({ name: 'quiz', cfg, key: Date.now() })
  // 構造マップの「例題」から始めた問題は、終わったら構造マップ(元の位置)へ戻す
  const [fromMap, setFromMap] = useState(false)
  const back = () => setScreen(fromMap ? { name: 'map' } : { name: 'home' })

  return (
    <GlossProvider>
    <div className="mx-auto h-full max-w-md overflow-hidden">
      {screen.name === 'home' && <Home store={store} onStart={(c) => { setFromMap(false); start(c) }} onZukan={(tab?: ZukanTab) => setScreen({ name: 'zukan', tab })} onMap={() => setScreen({ name: 'map' })} onKouryaku={() => setScreen({ name: 'kouryaku' })} onKakomon={() => setScreen({ name: 'kakomon' })} onGoro={() => setScreen({ name: 'goro' })} onNotes={() => setScreen({ name: 'notes' })} onBasic={() => setScreen({ name: 'basic' })} />}
      {screen.name === 'basic' && <Basics store={store} onBack={() => setScreen({ name: 'home' })} />}
      {screen.name === 'notes' && <NoteList subject="rinsho" onBack={() => setScreen({ name: 'home' })} />}
      {screen.name === 'quiz' && (
        <Quiz
          key={screen.key}
          cfg={screen.cfg}
          store={store}
          onExit={back}
          onFinish={(summary) => setScreen({ name: 'result', summary })}
        />
      )}
      {screen.name === 'result' && (
        <Result
          summary={screen.summary}
          store={store}
          onHome={back}
          onRetry={() => start(screen.summary.cfg)}
          onStart={start}
        />
      )}
      {screen.name === 'kakomon' && <Kakomon key={screen.key} store={store} nos={screen.nos} onBack={() => setScreen(screen.nos ? { name: 'goro' } : { name: 'home' })} />}
      {screen.name === 'goro' && <Goro onBack={() => setScreen({ name: 'home' })} onSolve={(nos) => setScreen({ name: 'kakomon', nos, key: Date.now() })} />}
      {screen.name === 'kouryaku' && <Kouryaku store={store} onBack={() => setScreen({ name: 'home' })} />}
      {screen.name === 'map' && <SimpleText onClose={() => { setFromMap(false); setScreen({ name: 'home' }) }} onSolve={(ids, title, kind) => { if (kind === 'kq') { setScreen({ name: 'kq', ids, title }); return } if (kind === 'tk') { setScreen({ name: 'tk', ids, title }); return } setFromMap(true); start({ mode: 'revenge', title, ids }) }} />}
      {screen.name === 'tk' && <Kouryaku key={screen.title} store={store} ids={screen.ids} onBack={() => setScreen({ name: 'map' })} />}
      {screen.name === 'kq' && <KokushiMini store={store} ids={screen.ids} title={screen.title} onBack={() => setScreen({ name: 'map' })} />}
      {screen.name === 'zukan' && <Zukan store={store} initialTab={screen.tab} onBack={() => setScreen({ name: 'home' })} />}
    </div>
    </GlossProvider>
  )
}
