'use client'

import { useState, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import {
  getSchedule,
  getScheduleLogs,
  pauseSchedule,
  resumeSchedule,
  triggerScheduleNow,
  cronToHuman,
  type Schedule,
  type ExecutionLog,
} from '@/lib/scheduler'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  Loader2,
  X,
  Plus,
  TrendingUp,
  Calendar,
  Mail,
  ChevronDown,
  ChevronUp,
  Settings,
  RefreshCw,
  AlertCircle,
  Info,
  Play,
  Pause,
} from 'lucide-react'

// Constants
const AGENT_ID = '698c3157ad2d5b3089ca4309'
const SCHEDULE_ID = '698c3180ebe6fd87d1dcc0f1'

// Theme colors - Dashboard Pro Dark
const THEME_VARS = {
  '--background': '220 25% 7%',
  '--foreground': '220 15% 85%',
  '--card': '220 22% 10%',
  '--card-foreground': '220 15% 85%',
  '--popover': '220 20% 13%',
  '--popover-foreground': '220 15% 85%',
  '--primary': '220 80% 55%',
  '--primary-foreground': '0 0% 100%',
  '--secondary': '220 18% 16%',
  '--secondary-foreground': '220 15% 80%',
  '--accent': '160 70% 45%',
  '--accent-foreground': '0 0% 100%',
  '--destructive': '0 75% 55%',
  '--destructive-foreground': '0 0% 100%',
  '--muted': '220 15% 20%',
  '--muted-foreground': '220 12% 55%',
  '--border': '220 18% 18%',
  '--input': '220 15% 24%',
  '--ring': '220 80% 55%',
  '--radius': '0.125rem',
} as React.CSSProperties

// TypeScript interfaces from real response structure
interface StockAnalysisResponse {
  status: string
  result?: {
    summary?: string
    data?: {
      stocks_analyzed?: any[]
      market_sentiment?: string
      email_sent?: boolean
      recipient_email?: string
    }
    items?: any[]
  }
  metadata?: {
    agent_name?: string
    timestamp?: string
  }
}

interface AnalysisHistory {
  id: string
  timestamp: string
  response: StockAnalysisResponse
  tickers: string[]
}

// Helper function to render markdown
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function formatTimestamp(timestamp: string) {
  if (!timestamp) return ''
  try {
    const date = new Date(timestamp)
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
  } catch {
    return timestamp
  }
}

// Sample data for demonstration
const SAMPLE_WATCHLIST = ['AAPL', 'MSFT', 'NVDA', 'GOOGL', 'AMZN']
const SAMPLE_HISTORY: AnalysisHistory[] = [
  {
    id: '1',
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    tickers: ['AAPL', 'MSFT'],
    response: {
      status: 'success',
      result: {
        summary: '## Market Analysis Summary\n\n**AAPL (Apple Inc.)**\n- Current Price: $182.45 (+2.3%)\n- Market Cap: $2.87T\n- Key Metric: Strong iPhone 15 sales driving revenue\n\n**MSFT (Microsoft)**\n- Current Price: $378.91 (+1.8%)\n- Market Cap: $2.81T\n- Key Metric: Azure cloud growth at 29% YoY\n\n### Market Sentiment\nBullish momentum driven by tech sector strength and positive earnings outlook.',
        data: {
          stocks_analyzed: [
            { ticker: 'AAPL', price: 182.45, change: 2.3 },
            { ticker: 'MSFT', price: 378.91, change: 1.8 },
          ],
          market_sentiment: 'Bullish',
          email_sent: true,
          recipient_email: 'portfolio@example.com',
        },
      },
      metadata: {
        agent_name: 'Stock Analysis Agent',
        timestamp: new Date(Date.now() - 3600000).toISOString(),
      },
    },
  },
  {
    id: '2',
    timestamp: new Date(Date.now() - 86400000).toISOString(),
    tickers: ['NVDA', 'GOOGL'],
    response: {
      status: 'success',
      result: {
        summary: '## Daily Stock Report\n\n**NVDA (NVIDIA)**\n- Current Price: $722.48 (+5.2%)\n- Market Cap: $1.78T\n- Key Metric: AI chip demand exceeding supply\n\n**GOOGL (Alphabet)**\n- Current Price: $139.67 (-0.5%)\n- Market Cap: $1.75T\n- Key Metric: Search ad revenue stable, Cloud growth strong',
        data: {
          stocks_analyzed: [
            { ticker: 'NVDA', price: 722.48, change: 5.2 },
            { ticker: 'GOOGL', price: 139.67, change: -0.5 },
          ],
          market_sentiment: 'Mixed',
          email_sent: true,
          recipient_email: 'portfolio@example.com',
        },
      },
      metadata: {
        agent_name: 'Stock Analysis Agent',
        timestamp: new Date(Date.now() - 86400000).toISOString(),
      },
    },
  },
]

export default function Home() {
  // Sample data toggle
  const [useSampleData, setUseSampleData] = useState(false)

  // Watchlist state
  const [watchlist, setWatchlist] = useState<string[]>([])
  const [newTicker, setNewTicker] = useState('')

  // Analysis state
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [latestAnalysis, setLatestAnalysis] = useState<StockAnalysisResponse | null>(null)
  const [analysisHistory, setAnalysisHistory] = useState<AnalysisHistory[]>([])
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Schedule state
  const [schedule, setSchedule] = useState<Schedule | null>(null)
  const [scheduleLogs, setScheduleLogs] = useState<ExecutionLog[]>([])
  const [loadingSchedule, setLoadingSchedule] = useState(false)
  const [scheduleAction, setScheduleAction] = useState<string | null>(null)

  // UI state
  const [expandedHistory, setExpandedHistory] = useState<string | null>(null)
  const [showSettings, setShowSettings] = useState(false)
  const [emailConfig, setEmailConfig] = useState('portfolio@example.com')

  // Load watchlist from localStorage
  useEffect(() => {
    if (useSampleData) {
      setWatchlist(SAMPLE_WATCHLIST)
      setAnalysisHistory(SAMPLE_HISTORY)
      setLatestAnalysis(SAMPLE_HISTORY[0]?.response ?? null)
    } else {
      const saved = localStorage.getItem('stock-watchlist')
      if (saved) {
        try {
          setWatchlist(JSON.parse(saved))
        } catch {
          setWatchlist([])
        }
      }
      const savedHistory = localStorage.getItem('analysis-history')
      if (savedHistory) {
        try {
          setAnalysisHistory(JSON.parse(savedHistory))
        } catch {
          setAnalysisHistory([])
        }
      }
    }
  }, [useSampleData])

  // Load schedule data
  useEffect(() => {
    loadScheduleData()
  }, [])

  async function loadScheduleData() {
    setLoadingSchedule(true)
    try {
      const scheduleData = await getSchedule(SCHEDULE_ID)
      setSchedule(scheduleData)

      const logs = await getScheduleLogs(SCHEDULE_ID, 10)
      setScheduleLogs(Array.isArray(logs) ? logs : [])
    } catch (error) {
      console.error('Failed to load schedule:', error)
    } finally {
      setLoadingSchedule(false)
    }
  }

  // Save watchlist to localStorage
  function saveWatchlist(list: string[]) {
    setWatchlist(list)
    if (!useSampleData) {
      localStorage.setItem('stock-watchlist', JSON.stringify(list))
    }
  }

  // Add ticker to watchlist
  function addTicker() {
    const ticker = newTicker.trim().toUpperCase()
    if (ticker && !watchlist.includes(ticker)) {
      saveWatchlist([...watchlist, ticker])
      setNewTicker('')
    }
  }

  // Remove ticker from watchlist
  function removeTicker(ticker: string) {
    saveWatchlist(watchlist.filter((t) => t !== ticker))
  }

  // Run stock analysis
  async function runAnalysis() {
    if (watchlist.length === 0) {
      setStatusMessage({ type: 'error', text: 'Add at least one stock ticker to analyze' })
      setTimeout(() => setStatusMessage(null), 3000)
      return
    }

    setIsAnalyzing(true)
    setStatusMessage(null)

    try {
      const message = `Analyze the following stocks: ${watchlist.join(', ')}. Include market trends, recent news, price movements, and key metrics. Email the analysis to ${emailConfig}`

      const result = await callAIAgent(message, AGENT_ID)

      if (result.success && result.response) {
        const response = result.response as StockAnalysisResponse
        setLatestAnalysis(response)

        // Add to history
        const newHistory: AnalysisHistory = {
          id: Date.now().toString(),
          timestamp: new Date().toISOString(),
          tickers: [...watchlist],
          response,
        }

        const updatedHistory = [newHistory, ...analysisHistory].slice(0, 20)
        setAnalysisHistory(updatedHistory)
        if (!useSampleData) {
          localStorage.setItem('analysis-history', JSON.stringify(updatedHistory))
        }

        setStatusMessage({
          type: 'success',
          text: response?.result?.data?.email_sent
            ? `Analysis complete! Email sent to ${response.result.data.recipient_email}`
            : 'Analysis complete!',
        })
      } else {
        setStatusMessage({ type: 'error', text: 'Analysis failed. Please try again.' })
      }
    } catch (error) {
      setStatusMessage({ type: 'error', text: 'Error running analysis. Please try again.' })
    } finally {
      setIsAnalyzing(false)
      setTimeout(() => setStatusMessage(null), 5000)
    }
  }

  // Schedule controls
  async function handlePauseResume() {
    if (!schedule) return
    setScheduleAction(schedule.is_paused ? 'resuming' : 'pausing')

    try {
      if (schedule.is_paused) {
        await resumeSchedule(SCHEDULE_ID)
      } else {
        await pauseSchedule(SCHEDULE_ID)
      }
      await loadScheduleData()
    } catch (error) {
      console.error('Schedule action failed:', error)
    } finally {
      setScheduleAction(null)
    }
  }

  async function handleTriggerNow() {
    setScheduleAction('triggering')
    try {
      await triggerScheduleNow(SCHEDULE_ID)
      setTimeout(loadScheduleData, 2000)
    } catch (error) {
      console.error('Trigger failed:', error)
    } finally {
      setScheduleAction(null)
    }
  }

  return (
    <div style={THEME_VARS} className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <TrendingUp className="h-6 w-6 text-accent" />
              <h1 className="text-xl font-semibold tracking-tight">Stock Analysis Dashboard</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Sample Data</span>
                <button
                  onClick={() => setUseSampleData(!useSampleData)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-sm transition-colors ${
                    useSampleData ? 'bg-accent' : 'bg-muted'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-sm bg-white transition-transform ${
                      useSampleData ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowSettings(!showSettings)}
                className="gap-2"
              >
                <Settings className="h-4 w-4" />
                Settings
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Overview & Watchlist */}
          <div className="lg:col-span-2 space-y-6">
            {/* Portfolio Overview */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-medium">Portfolio Overview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Stocks Tracked</p>
                    <p className="text-2xl font-semibold">{watchlist.length}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Last Analysis</p>
                    <p className="text-sm font-medium">
                      {latestAnalysis?.metadata?.timestamp
                        ? formatTimestamp(latestAnalysis.metadata.timestamp)
                        : useSampleData
                        ? '1 hour ago'
                        : 'Never'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Next Run</p>
                    <p className="text-sm font-medium">
                      {schedule && !schedule.is_paused
                        ? schedule.next_run
                          ? formatTimestamp(schedule.next_run)
                          : 'Tomorrow 7:00 AM'
                        : 'Paused'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Watchlist Panel */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-medium">Watchlist</CardTitle>
                <CardDescription className="text-xs">
                  Add stock tickers to track and analyze
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Add ticker input */}
                <div className="flex gap-2">
                  <Input
                    placeholder="Enter ticker (e.g., AAPL)"
                    value={newTicker}
                    onChange={(e) => setNewTicker(e.target.value.toUpperCase())}
                    onKeyDown={(e) => e.key === 'Enter' && addTicker()}
                    className="flex-1 bg-input border-border"
                  />
                  <Button onClick={addTicker} size="sm" className="gap-2">
                    <Plus className="h-4 w-4" />
                    Add
                  </Button>
                </div>

                {/* Ticker badges */}
                {watchlist.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {watchlist.map((ticker) => (
                      <Badge
                        key={ticker}
                        variant="secondary"
                        className="px-3 py-1 text-sm font-medium bg-secondary hover:bg-secondary/80 group"
                      >
                        {ticker}
                        <button
                          onClick={() => removeTicker(ticker)}
                          className="ml-2 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No stocks in watchlist. Add tickers to get started.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex gap-3">
                  <Button
                    onClick={runAnalysis}
                    disabled={isAnalyzing || watchlist.length === 0}
                    className="flex-1 gap-2 bg-primary hover:bg-primary/90"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-4 w-4" />
                        Run Analysis Now
                      </>
                    )}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => setExpandedHistory(expandedHistory ? null : 'all')}
                    className="gap-2"
                  >
                    <Calendar className="h-4 w-4" />
                    View History
                  </Button>
                </div>

                {/* Status message */}
                {statusMessage && (
                  <div
                    className={`mt-4 p-3 rounded-sm flex items-center gap-2 text-sm ${
                      statusMessage.type === 'success'
                        ? 'bg-accent/10 text-accent border border-accent/20'
                        : 'bg-destructive/10 text-destructive border border-destructive/20'
                    }`}
                  >
                    {statusMessage.type === 'success' ? (
                      <Info className="h-4 w-4" />
                    ) : (
                      <AlertCircle className="h-4 w-4" />
                    )}
                    {statusMessage.text}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Latest Analysis Preview */}
            {latestAnalysis && (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base font-medium">Latest Analysis</CardTitle>
                    <Badge
                      variant={latestAnalysis.status === 'success' ? 'default' : 'destructive'}
                      className="text-xs"
                    >
                      {latestAnalysis.status}
                    </Badge>
                  </div>
                  <CardDescription className="text-xs">
                    {latestAnalysis?.metadata?.timestamp
                      ? formatTimestamp(latestAnalysis.metadata.timestamp)
                      : ''}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Market sentiment */}
                  {latestAnalysis?.result?.data?.market_sentiment && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">Market Sentiment:</span>
                      <Badge
                        variant="secondary"
                        className={
                          latestAnalysis.result.data.market_sentiment.toLowerCase() === 'bullish'
                            ? 'bg-accent/20 text-accent'
                            : latestAnalysis.result.data.market_sentiment.toLowerCase() === 'bearish'
                            ? 'bg-destructive/20 text-destructive'
                            : 'bg-muted'
                        }
                      >
                        {latestAnalysis.result.data.market_sentiment}
                      </Badge>
                    </div>
                  )}

                  {/* Summary */}
                  <div className="prose prose-sm max-w-none">
                    {latestAnalysis?.result?.summary ? (
                      renderMarkdown(latestAnalysis.result.summary)
                    ) : (
                      <p className="text-sm text-muted-foreground">No summary available</p>
                    )}
                  </div>

                  {/* Email status */}
                  {latestAnalysis?.result?.data?.email_sent && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Mail className="h-4 w-4" />
                      <span>
                        Email sent to {latestAnalysis.result.data.recipient_email ?? 'recipient'}
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Analysis History */}
            {expandedHistory && analysisHistory.length > 0 && (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base font-medium">Analysis History</CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setExpandedHistory(null)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[500px] pr-4">
                    <div className="space-y-3">
                      {analysisHistory.map((item) => (
                        <Card key={item.id} className="bg-muted/50">
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium">
                                  {formatTimestamp(item.timestamp)}
                                </span>
                                <Badge variant="outline" className="text-xs">
                                  {item.tickers.join(', ')}
                                </Badge>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  setExpandedHistory(expandedHistory === item.id ? 'all' : item.id)
                                }
                              >
                                {expandedHistory === item.id ? (
                                  <ChevronUp className="h-4 w-4" />
                                ) : (
                                  <ChevronDown className="h-4 w-4" />
                                )}
                              </Button>
                            </div>
                          </CardHeader>
                          {expandedHistory === item.id && (
                            <CardContent className="pt-0 space-y-3">
                              <Separator />
                              {item.response?.result?.summary ? (
                                renderMarkdown(item.response.result.summary)
                              ) : (
                                <p className="text-sm text-muted-foreground">
                                  No summary available
                                </p>
                              )}
                            </CardContent>
                          )}
                        </Card>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Column - Schedule Management */}
          <div className="space-y-6">
            {/* Schedule Status */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-medium">Schedule Management</CardTitle>
                <CardDescription className="text-xs">
                  Automated daily analysis at 7:00 AM ET
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {loadingSchedule ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : schedule ? (
                  <>
                    {/* Status badge */}
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Status</span>
                      <Badge
                        variant={schedule.is_paused ? 'secondary' : 'default'}
                        className={
                          schedule.is_paused
                            ? 'bg-muted text-muted-foreground'
                            : 'bg-accent text-accent-foreground'
                        }
                      >
                        {schedule.is_paused ? 'Paused' : 'Active'}
                      </Badge>
                    </div>

                    {/* Schedule info */}
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Frequency</span>
                        <span className="font-medium">
                          {schedule.cron_expression
                            ? cronToHuman(schedule.cron_expression)
                            : 'Daily at 7:00 AM'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Timezone</span>
                        <span className="font-medium">
                          {schedule.timezone ?? 'America/New_York'}
                        </span>
                      </div>
                      {!schedule.is_paused && schedule.next_run && (
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Next Run</span>
                          <span className="font-medium">
                            {formatTimestamp(schedule.next_run)}
                          </span>
                        </div>
                      )}
                    </div>

                    <Separator />

                    {/* Control buttons */}
                    <div className="space-y-2">
                      <Button
                        onClick={handlePauseResume}
                        disabled={scheduleAction === 'pausing' || scheduleAction === 'resuming'}
                        variant="secondary"
                        className="w-full gap-2"
                      >
                        {scheduleAction === 'pausing' || scheduleAction === 'resuming' ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : schedule.is_paused ? (
                          <Play className="h-4 w-4" />
                        ) : (
                          <Pause className="h-4 w-4" />
                        )}
                        {schedule.is_paused ? 'Resume Schedule' : 'Pause Schedule'}
                      </Button>
                      <Button
                        onClick={handleTriggerNow}
                        disabled={scheduleAction === 'triggering'}
                        variant="outline"
                        className="w-full gap-2"
                      >
                        {scheduleAction === 'triggering' ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Triggering...
                          </>
                        ) : (
                          <>
                            <RefreshCw className="h-4 w-4" />
                            Run Now
                          </>
                        )}
                      </Button>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No schedule configured
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Execution History */}
            {scheduleLogs.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base font-medium">Execution History</CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[300px] pr-4">
                    <div className="space-y-2">
                      {scheduleLogs.map((log, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-2 rounded-sm bg-muted/50 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <Badge
                              variant={log.status === 'success' ? 'default' : 'destructive'}
                              className="text-xs px-2 py-0"
                            >
                              {log.status}
                            </Badge>
                            <span className="text-muted-foreground">
                              {log.execution_time
                                ? formatTimestamp(log.execution_time)
                                : 'Recent'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            )}

            {/* Agent Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-medium">Agent Info</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Agent</span>
                  <span className="font-medium">Stock Analysis Agent</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <Badge
                    variant={isAnalyzing ? 'default' : 'secondary'}
                    className={isAnalyzing ? 'bg-primary animate-pulse' : ''}
                  >
                    {isAnalyzing ? 'Running' : 'Idle'}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-medium">Settings</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowSettings(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Email Address</label>
                <Input
                  type="email"
                  value={emailConfig}
                  onChange={(e) => setEmailConfig(e.target.value)}
                  placeholder="portfolio@example.com"
                  className="bg-input border-border"
                />
                <p className="text-xs text-muted-foreground">
                  Analysis reports will be sent to this email
                </p>
              </div>
              <Separator />
              <Button
                onClick={() => setShowSettings(false)}
                className="w-full bg-primary hover:bg-primary/90"
              >
                Save Settings
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
