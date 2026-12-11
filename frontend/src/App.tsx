
import { useEffect, useState } from 'react'
import {
  Activity, ArrowRight, CheckCircle2, CircleAlert,
  Code2, FileCode2, Files, GitBranch, LayoutDashboard,
  LoaderCircle, Network, Play, Search, ShieldCheck,
  Terminal, Workflow, Zap,
} from 'lucide-react'
import './App.css'

type View = 'overview' | 'explorer' | 'impact'
type ApiStatus = 'checking' | 'online' | 'offline'
type Result = Record<string, unknown>

function getNumber(data: Result | null, keys: string[]) {
  if (!data) return null

  for (const key of keys) {
    const value = data[key]
    if (typeof value === 'number') return value
  }

  return null
}

function App() {
  const [view, setView] = useState<View>('overview')
  const [status, setStatus] = useState<ApiStatus>('checking')
  const [result, setResult] = useState<Result | null>(null)
  const [resultTitle, setResultTitle] = useState('Analysis output')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [lastScan, setLastScan] = useState<Result | null>(null)
  const [targetFile, setTargetFile] = useState(
    'impact_demo.py'
  )
  const [targetSymbol, setTargetSymbol] = useState(
    'validate_token'
  )

  useEffect(() => {
    fetch('/health')
      .then(response => {
        if (!response.ok) throw new Error()
        setStatus('online')
      })
      .catch(() => setStatus('offline'))
  }, [])

  async function request(
    path: string,
    title: string,
    options?: RequestInit
  ) {
    setLoading(true)
    setError('')
    setResult(null)
    setResultTitle(title)

    try {
      const response = await fetch(path, options)
      const data: unknown = await response.json()

      if (!response.ok) {
        const detail =
          typeof data === 'object' &&
          data !== null &&
          'detail' in data
            ? JSON.stringify(data.detail)
            : `HTTP ${response.status}`

        throw new Error(detail)
      }

      if (
        typeof data !== 'object' ||
        data === null ||
        Array.isArray(data)
      ) {
        throw new Error('Unexpected API response')
      }

      const parsed = data as Result
      setResult(parsed)

      if (path.endsWith('/scan')) {
        setLastScan(parsed)
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Request failed'
      )
    } finally {
      setLoading(false)
    }
  }

  function scanRepository() {
    request('/api/repositories/scan', 'Repository scan', {
      method: 'POST',
    })
  }

  function loadDependencies() {
    request('/api/repositories/graph', 'Dependency graph')
  }

  function analyzeImpact() {
    request('/api/repositories/symbol-impact', 'Symbol impact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target_file: targetFile,
        target_symbol: targetSymbol,
      }),
    })
  }

  const files = getNumber(lastScan, [
    'total_files', 'files_scanned', 'python_files',
  ])
  const functions = getNumber(lastScan, [
    'total_functions', 'function_count',
  ])
  const classes = getNumber(lastScan, [
    'total_classes', 'class_count',
  ])

  const navigation = [
    { id: 'overview' as const, icon: LayoutDashboard, label: 'Overview' },
    { id: 'explorer' as const, icon: Network, label: 'Dependencies' },
    { id: 'impact' as const, icon: GitBranch, label: 'Change impact' },
  ]

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Workflow size={22} strokeWidth={2.1} />
          </div>
          <div>
            <div className="brand-name">repopilot<span>.</span></div>
            <div className="brand-subtitle">CODE INTELLIGENCE</div>
          </div>
        </div>

        <div className="sidebar-section-label">WORKSPACE</div>

        <nav className="navigation">
          {navigation.map(item => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                className={`nav-item ${view === item.id ? 'active' : ''}`}
                onClick={() => setView(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {view === item.id && <span className="nav-active-dot" />}
              </button>
            )
          })}
        </nav>

        <div className="sidebar-section-label second-label">PROJECT</div>

        <div className="project-tile">
          <div className="project-icon"><Code2 size={17} /></div>
          <div>
            <strong>RepoPilot</strong>
            <span>Local Python backend</span>
          </div>
          <span className="project-indicator" />
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <ShieldCheck size={18} />
            <div>
              <strong>Local analysis</strong>
              <span>Runs against your backend</span>
            </div>
          </div>
          <div className="sidebar-footer">
            <Terminal size={14} />
            <span>Developer preview</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Workspace</span>
            <span className="breadcrumb-divider">/</span>
            <strong>{
              view === 'overview' ? 'Overview'
                : view === 'explorer' ? 'Dependencies'
                  : 'Change impact'
            }</strong>
          </div>

          <div className={`connection ${status}`}>
            {status === 'checking'
              ? <LoaderCircle size={14} className="spin" />
              : status === 'online'
                ? <CheckCircle2 size={14} />
                : <CircleAlert size={14} />}
            <span>{
              status === 'online' ? 'API connected'
                : status === 'offline' ? 'API offline'
                  : 'Connecting'
            }</span>
          </div>
        </header>

        <div className="page-content">
          {view === 'overview' && (
            <>
              <div className="page-heading">
                <div className="kicker"><span className="kicker-line" /> WORKSPACE OVERVIEW</div>
                <h1>Understand your code<span className="blue-period">.</span></h1>
                <p>
                  Explore repository structure, trace dependencies,
                  and see how changes ripple through your codebase.
                </p>
              </div>

              <div className="metrics-grid">
                <Metric
                  icon={<Files size={19} />}
                  label="Files indexed"
                  value={files}
                  caption="Python source files"
                />
                <Metric
                  icon={<FileCode2 size={19} />}
                  label="Functions found"
                  value={functions}
                  caption="From repository scan"
                />
                <Metric
                  icon={<Code2 size={19} />}
                  label="Classes found"
                  value={classes}
                  caption="From repository scan"
                />
              </div>

              <div className="section-heading">
                <div>
                  <h2>Analysis workspace</h2>
                  <p>Start exploring your codebase.</p>
                </div>
                <span className="section-tag"><Activity size={13} /> LIVE BACKEND</span>
              </div>

              <div className="feature-grid">
                <div className="feature-card primary-feature">
                  <div className="feature-top">
                    <div className="feature-icon"><Search size={21} /></div>
                    <span className="feature-label">01 / DISCOVER</span>
                  </div>
                  <div>
                    <h3>Repository scanner</h3>
                    <p>
                      Parse Python source files and extract
                      structural information from your codebase.
                    </p>
                  </div>
                  <button
                    className="primary-button"
                    onClick={scanRepository}
                    disabled={loading || status !== 'online'}
                  >
                    {loading ? 'Analyzing...' : 'Scan repository'}
                    {loading
                      ? <LoaderCircle size={16} className="spin" />
                      : <ArrowRight size={16} />}
                  </button>
                </div>

                <div className="feature-card">
                  <div className="feature-top">
                    <div className="feature-icon"><Network size={21} /></div>
                    <span className="feature-label">02 / CONNECT</span>
                  </div>
                  <div>
                    <h3>Dependency explorer</h3>
                    <p>
                      Examine imports and relationships between
                      Python modules.
                    </p>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => setView('explorer')}
                  >
                    Explore dependencies <ArrowRight size={16} />
                  </button>
                </div>

                <div className="feature-card">
                  <div className="feature-top">
                    <div className="feature-icon"><GitBranch size={21} /></div>
                    <span className="feature-label">03 / PREDICT</span>
                  </div>
                  <div>
                    <h3>Change impact</h3>
                    <p>
                      Identify functions that may be affected
                      when a local symbol changes.
                    </p>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => setView('impact')}
                  >
                    Analyze impact <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            </>
          )}

          {view === 'explorer' && (
            <>
              <div className="page-heading">
                <div className="kicker"><span className="kicker-line" /> CODE STRUCTURE</div>
                <h1>Dependency explorer<span className="blue-period">.</span></h1>
                <p>
                  Inspect the dependency relationships discovered
                  by RepoPilot's Python import analyzer.
                </p>
              </div>

              <div className="tool-panel">
                <div className="tool-panel-header">
                  <div className="large-feature-icon"><Network size={25} /></div>
                  <div>
                    <h2>Build dependency graph</h2>
                    <p>Analyze file-level import relationships.</p>
                  </div>
                </div>
                <button
                  className="primary-button"
                  onClick={loadDependencies}
                  disabled={loading || status !== 'online'}
                >
                  {loading ? 'Building graph...' : 'Generate graph data'}
                  <ArrowRight size={16} />
                </button>
              </div>
            </>
          )}

          {view === 'impact' && (
            <>
              <div className="page-heading">
                <div className="kicker"><span className="kicker-line" /> CHANGE INTELLIGENCE</div>
                <h1>Trace the impact<span className="blue-period">.</span></h1>
                <p>
                  Identify direct and indirect callers of a
                  selected Python function.
                </p>
              </div>

              <div className="tool-panel">
                <div className="tool-panel-header">
                  <div className="large-feature-icon"><GitBranch size={25} /></div>
                  <div>
                    <h2>Symbol impact analysis</h2>
                    <p>
                      Enter a backend-relative file path and a function name.
                    </p>
                  </div>
                </div>

                <div className="form-grid">
                  <label>
                    <span>PYTHON FILE</span>
                    <input
                      value={targetFile}
                      onChange={e => setTargetFile(e.target.value)}
                      placeholder="impact_demo.py"
                    />
                  </label>

                  <label>
                    <span>TARGET SYMBOL</span>
                    <input
                      value={targetSymbol}
                      onChange={e => setTargetSymbol(e.target.value)}
                      placeholder="validate_token"
                    />
                  </label>
                </div>

                <button
                  className="primary-button"
                  onClick={analyzeImpact}
                  disabled={
                    loading || status !== 'online' ||
                    !targetFile.trim() || !targetSymbol.trim()
                  }
                >
                  <Play size={15} />
                  {loading ? 'Tracing...' : 'Analyze change impact'}
                </button>
              </div>
            </>
          )}

          <div className="results-panel">
            <div className="results-header">
              <div className="results-title">
                <Terminal size={17} />
                <strong>{resultTitle}</strong>
              </div>
              <span className="results-format">JSON RESPONSE</span>
            </div>

            <div className="results-body">
              {loading ? (
                <div className="empty-state">
                  <LoaderCircle size={26} className="spin" />
                  <p>Analyzing repository...</p>
                </div>
              ) : error ? (
                <div className="error-state">
                  <CircleAlert size={20} />
                  <span>{error}</span>
                </div>
              ) : result ? (
                <pre>{JSON.stringify(result, null, 2)}</pre>
              ) : (
                <div className="empty-state">
                  <div className="empty-icon"><Zap size={23} /></div>
                  <strong>Ready when you are</strong>
                  <p>
                    Run an analysis to see the actual API
                    response here.
                  </p>
                </div>
              )}
            </div>
          </div>

          <footer className="page-footer">
            <span>REPOPILOT / DEVELOPER PREVIEW</span>
            <span><Activity size={13} /> Powered by FastAPI + React</span>
          </footer>
        </div>
      </main>
    </div>
  )
}

function Metric({
  icon, label, value, caption,
}: {
  icon: React.ReactNode
  label: string
  value: number | null
  caption: string
}) {
  return (
    <div className="metric-card">
      <div className="metric-top">
        <span>{label}</span>
        <div className="metric-icon">{icon}</div>
      </div>
      <div className="metric-value">
        {value === null ? '—' : value.toLocaleString()}
      </div>
      <div className="metric-caption">{caption}</div>
    </div>
  )
}

export default App
