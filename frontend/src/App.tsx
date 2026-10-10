import { useState, useMemo, useEffect } from 'react'
import {
  Briefcase,
  Building2,
  MapPin,
  Sparkles,
  Bookmark,
  Send,
  CheckCircle2,
  RefreshCw,
  SlidersHorizontal,
  LayoutGrid,
  List,
  ExternalLink,
  ChevronRight,
  Euro,
  GraduationCap,
  Layers,
  FilterX,
  FileText
} from 'lucide-react'
import { cn } from './lib/utils'
import { Sidebar, SidebarSection, SidebarItem, SidebarFooter } from './components/steam-ui/sidebar'
import { Card, CardHeader, CardTitle, CardFooter } from './components/steam-ui/card'
import { Button } from './components/steam-ui/button'
import { StatusDot } from './components/steam-ui/status-dot'
import { SearchInput } from './components/steam-ui/input'
import { Badge } from './components/steam-ui/badge'
import { SearchPanel } from './components/SearchPanel'
import type { Source, Opportunity } from './types'

const App = () => {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([])
  const [activeNav, setActiveNav] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [onlyHighMatch, setOnlyHighMatch] = useState(false)
  const [onlyGoodSalary, setOnlyGoodSalary] = useState(false)
  const [sortBy, setSortBy] = useState<'match' | 'salary' | 'recent'>('match')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [selectedOpp, setSelectedOpp] = useState<Opportunity | null>(null)
  const [isSyncing, setIsSyncing] = useState(false)
  const [sources, setSources] = useState<Source[]>([])
  const [backendPort, setBackendPort] = useState<number | null>(null)

  const fetchOpportunities = async (port: number) => {
    try {
      setIsSyncing(true)
      const data = await window.backend.opportunities(port)
      setOpportunities(data)
    } catch (err) {
      console.error(err)
    } finally {
      setIsSyncing(false)
    }
  }

  // Fetch sources and opportunities when backend is ready
  useEffect(() => {
    const fetchIfReady = (status: any) => {
      if (status.kind === "ready") {
        setBackendPort(status.port)
        window.backend.sources(status.port).then(setSources).catch(console.error)
        fetchOpportunities(status.port)
      } else {
        setBackendPort(null)
      }
    }

    window.backend.status().then(fetchIfReady).catch(console.error)
    window.backend.onStatusChange(fetchIfReady)
  }, [])



  const getSourceVariant = (id: string) => {
    const source = sources.find((s) => s.id === id)
    if (!source) return undefined
    if (source.health_status === "ok") return "healthy"
    if (source.health_status === "timeout") return "warning"
    if (source.health_status === "error") return "error"
    return "offline"
  }

  // Toggle favorite
  const toggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setOpportunities((prev) =>
      prev.map((o) => (o.id === id ? { ...o, isFavorite: !o.isFavorite } : o))
    )
  }

  const handleSync = () => {
    if (backendPort) {
      fetchOpportunities(backendPort)
    }
  }

  // Counts
  const counts = useMemo(() => {
    return {
      all: opportunities.length,
      arbeitsagentur: opportunities.filter((o) => o.source === 'arbeitsagentur').length,
      stepstone: opportunities.filter((o) => o.source === 'stepstone').length,
      ausbildung_de: opportunities.filter((o) => o.source === 'ausbildung_de').length,
      favorites: opportunities.filter((o) => o.isFavorite).length
    }
  }, [opportunities])

  // Filtered & Sorted list
  const filteredOpportunities = useMemo(() => {
    return opportunities
      .filter((opp) => {
        // Navigation filter
        if (activeNav === 'favorites') {
          if (!opp.isFavorite) return false
        } else if (activeNav !== 'all') {
          if (opp.source !== activeNav) return false
        }

        // Search Query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase()
          const matchesTitle = opp.title.toLowerCase().includes(q)
          const matchesCompany = opp.company.toLowerCase().includes(q)
          const matchesCity = opp.city.toLowerCase().includes(q)
          const matchesTag = opp.tags.some((t) => t.toLowerCase().includes(q))
          if (!matchesTitle && !matchesCompany && !matchesCity && !matchesTag) return false
        }

        // Quick filter chips
        if (onlyHighMatch && opp.match_score < 90) return false
        if (onlyGoodSalary && opp.salary_amount < 1200) return false

        return true
      })
      .sort((a, b) => {
        if (sortBy === 'match') return b.match_score - a.match_score
        if (sortBy === 'salary') return b.salary_amount - a.salary_amount
        return 0
      })
  }, [opportunities, activeNav, searchQuery, onlyHighMatch, onlyGoodSalary, sortBy])

  return (
    <div className="flex h-screen w-full flex-col bg-[#12141c] text-zinc-100 overflow-hidden font-sans">
      {/* ── Native Window Titlebar ────────────────────────────────────────────── */}
      <header
        className="flex h-11 shrink-0 items-center justify-between border-b border-white/[0.06] bg-[#161822] px-3.5 select-none"
        style={{ WebkitAppRegion: 'drag' } as any}
      >
        {/* Left: App Brand & Connection Status */}
        <div className="flex items-center gap-3" style={{ WebkitAppRegion: 'no-drag' } as any}>
          <div className="flex items-center gap-2">
            <div className="flex h-6.5 w-6.5 items-center justify-center rounded-md bg-blue-600/20 text-blue-400 border border-blue-500/30">
              <Briefcase className="h-3.5 w-3.5" />
            </div>
            <span className="text-xs font-semibold tracking-tight text-zinc-200">
              Ausbildung Automator
            </span>
            <span className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-mono text-zinc-400 border border-white/[0.04]">
              v2.0
            </span>
          </div>

          <div className="h-3 w-px bg-white/[0.08]" />

          <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 font-medium">
            <StatusDot variant="healthy" size="sm" />
            <span>3 Quellen aktiv</span>
          </div>
        </div>

        {/* Center: Quick Search Bar */}
        <div className="w-80 max-w-sm" style={{ WebkitAppRegion: 'no-drag' } as any}>
          <SearchInput
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onClear={() => setSearchQuery('')}
            placeholder="Beruf, Firma oder Ort suchen..."
          />
        </div>

        {/* Right: Actions & Window Controls */}
        <div className="flex items-center gap-3" style={{ WebkitAppRegion: 'no-drag' } as any}>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleSync}
            disabled={isSyncing}
            className="text-xs h-7.5"
          >
            <RefreshCw className={cn("h-3 w-3", isSyncing && "animate-spin text-blue-400")} />
            <span>{isSyncing ? "Synchronisiere..." : "Scrape neu"}</span>
          </Button>

          <div className="h-3 w-px bg-white/[0.08]" />

          {/* Window Control Buttons */}
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-zinc-600/60 hover:bg-amber-500 transition-colors cursor-pointer" />
            <div className="h-2.5 w-2.5 rounded-full bg-zinc-600/60 hover:bg-emerald-500 transition-colors cursor-pointer" />
            <div className="h-2.5 w-2.5 rounded-full bg-zinc-600/60 hover:bg-rose-500 transition-colors cursor-pointer" />
          </div>
        </div>
      </header>

      {/* ── Main Workspace ────────────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">
        {/* ── Left Sidebar Navigation ────────────────────────────────────────── */}
        <Sidebar>
          <div className="flex flex-col gap-1 overflow-y-auto pt-2">
            {/* Profile Overview Chip */}
            <div className="mx-3 mb-2 rounded-lg bg-white/[0.03] border border-white/[0.06] p-2.5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  Suchprofil
                </span>
                <Badge variant="primary" className="text-[10px] px-1.5 py-0">Aktiv</Badge>
              </div>
              <p className="text-xs font-medium text-zinc-200 truncate">Fachinformatiker (alle)</p>
              <p className="text-[11px] text-zinc-400">Berlin + 50 km • B1 Deutsch</p>
            </div>

            {/* Section: Quellen / Scraper */}
            <SidebarSection title="Jobbörsen & Quellen">
              <SidebarItem
                active={activeNav === 'all'}
                onClick={() => setActiveNav('all')}
                icon={<Layers className="h-4 w-4" />}
                badge={counts.all}
              >
                Alle Angebote
              </SidebarItem>

              <SidebarItem
                active={activeNav === 'arbeitsagentur'}
                onClick={() => setActiveNav('arbeitsagentur')}
                icon={<Building2 className="h-4 w-4" />}
                statusVariant={getSourceVariant('arbeitsagentur')}
                badge={counts.arbeitsagentur}
              >
                Arbeitsagentur
              </SidebarItem>

              <SidebarItem
                active={activeNav === 'stepstone'}
                onClick={() => setActiveNav('stepstone')}
                icon={<Building2 className="h-4 w-4" />}
                statusVariant={getSourceVariant('stepstone')}
                badge={counts.stepstone}
              >
                StepStone
              </SidebarItem>

              <SidebarItem
                active={activeNav === 'ausbildung_de'}
                onClick={() => setActiveNav('ausbildung_de')}
                icon={<GraduationCap className="h-4 w-4" />}
                statusVariant={getSourceVariant('ausbildung_de')}
                badge={counts.ausbildung_de}
              >
                Ausbildung.de
              </SidebarItem>
            </SidebarSection>

            {/* Section: Pipeline */}
            <SidebarSection title="Bewerbungs-Pipeline">
              <SidebarItem
                active={activeNav === 'favorites'}
                onClick={() => setActiveNav('favorites')}
                icon={<Bookmark className="h-4 w-4" />}
                badge={counts.favorites}
              >
                Gespeicherte Stellen
              </SidebarItem>
              <SidebarItem icon={<Send className="h-4 w-4" />} badge={0}>
                Bewerbungen gesendet
              </SidebarItem>
              <SidebarItem icon={<CheckCircle2 className="h-4 w-4" />} badge={0}>
                Rückmeldungen
              </SidebarItem>
            </SidebarSection>
          </div>

          {/* Sidebar Footer */}
          <SidebarFooter>
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <span className="flex items-center gap-1.5 font-medium">
                <StatusDot variant="healthy" size="sm" />
                SQLite WAL aktiv
              </span>
              <span className="font-mono text-zinc-400">32ms</span>
            </div>
          </SidebarFooter>
        </Sidebar>

        {/* ── Main Stage ──────────────────────────────────────────────────────── */}
        <main className="flex flex-1 flex-col bg-[#1a1d27] overflow-hidden">
          {/* ── Search Panel ──────────────────────────────────────────────────────── */}
          {backendPort && (
            <div className="shrink-0 p-6 pb-2">
              <SearchPanel 
                port={backendPort} 
                sources={sources} 
                onSearchCompleted={handleSync} 
              />
            </div>
          )}

          {/* Action & Filter Toolbar */}
          <div className="flex shrink-0 items-center justify-between border-b border-white/[0.06] bg-[#181b25] px-6 py-3">
            {/* Left: Summary Title & Quick Chips */}
            <div className="flex items-center gap-3">
              <div>
                <h1 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
                  <span>
                    {activeNav === 'all' && 'Alle Ausbildungsangebote'}
                    {activeNav === 'arbeitsagentur' && 'Bundesagentur für Arbeit'}
                    {activeNav === 'stepstone' && 'StepStone Deutschland'}
                    {activeNav === 'ausbildung_de' && 'Ausbildung.de'}
                    {activeNav === 'favorites' && 'Gespeicherte Favoriten'}
                  </span>
                  <span className="text-xs font-normal text-zinc-400">
                    ({filteredOpportunities.length} Treffer)
                  </span>
                </h1>
              </div>

              <div className="h-4 w-px bg-white/[0.08]" />

              {/* Quick Filter Chips */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setOnlyHighMatch(!onlyHighMatch)}
                  className={cn(
                    "flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors border cursor-pointer",
                    onlyHighMatch
                      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                      : "bg-white/[0.03] text-zinc-400 border-white/[0.06] hover:text-zinc-200 hover:bg-white/[0.06]"
                  )}
                >
                  <Sparkles className="h-3 w-3 text-emerald-400" />
                  <span>Top-Match (≥ 90%)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyGoodSalary(!onlyGoodSalary)}
                  className={cn(
                    "flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors border cursor-pointer",
                    onlyGoodSalary
                      ? "bg-blue-500/15 text-blue-300 border-blue-500/30"
                      : "bg-white/[0.03] text-zinc-400 border-white/[0.06] hover:text-zinc-200 hover:bg-white/[0.06]"
                  )}
                >
                  <Euro className="h-3 w-3 text-blue-400" />
                  <span>Ab 1.200 € / Mt.</span>
                </button>
              </div>
            </div>

            {/* Right: Sort & View Controls */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 text-xs text-zinc-400">
                <SlidersHorizontal className="h-3.5 w-3.5 text-zinc-400" />
                <span>Sortierung:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="rounded-md bg-white/[0.04] border border-white/[0.08] px-2 py-1 text-xs text-zinc-200 outline-none cursor-pointer focus:border-blue-500/40"
                >
                  <option value="match" className="bg-[#1e222f] text-zinc-200">Beste Übereinstimmung</option>
                  <option value="salary" className="bg-[#1e222f] text-zinc-200">Höchste Vergütung</option>
                  <option value="recent" className="bg-[#1e222f] text-zinc-200">Neueste Inserate</option>
                </select>
              </div>

              <div className="h-4 w-px bg-white/[0.08]" />

              <div className="flex items-center rounded-lg bg-white/[0.04] p-0.5 border border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={cn(
                    "rounded p-1 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer",
                    viewMode === 'grid' && "bg-white/[0.1] text-white"
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={cn(
                    "rounded p-1 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer",
                    viewMode === 'list' && "bg-white/[0.1] text-white"
                  )}
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Opportunities Container */}
          <div className="flex-1 overflow-y-auto p-6">
            {filteredOpportunities.length === 0 ? (
              /* ── Empty State ─────────────────────────────────────────────────── */
              <div className="flex h-full min-h-[360px] flex-col items-center justify-center text-center p-8">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.04] border border-white/[0.08] text-zinc-400 mb-3">
                  <FilterX className="h-6 w-6" />
                </div>
                <h3 className="text-sm font-semibold text-zinc-200">
                  Keine Ausbildungsangebote gefunden
                </h3>
                <p className="mt-1 max-w-sm text-xs text-zinc-400">
                  Für deine aktuellen Suchfilter oder Suchbegriffe wurden keine Treffer geliefert.
                </p>
                <div className="mt-4 flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setSearchQuery('')
                      setOnlyHighMatch(false)
                      setOnlyGoodSalary(false)
                      setActiveNav('all')
                    }}
                  >
                    Filter zurücksetzen
                  </Button>
                </div>
              </div>
            ) : viewMode === 'grid' ? (
              /* ── Grid View ───────────────────────────────────────────────────── */
              <div className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-4">
                {filteredOpportunities.map((opp) => (
                  <Card
                    key={opp.id}
                    onClick={() => setSelectedOpp(opp)}
                    className="relative"
                  >
                    <CardHeader>
                      {/* Company & Top Badge */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white/[0.06] border border-white/[0.08] text-xs font-bold text-zinc-300">
                            {opp.company.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-zinc-300 truncate">
                              {opp.company}
                            </p>
                            <p className="text-[11px] text-zinc-400 flex items-center gap-1 truncate">
                              <MapPin className="h-3 w-3 shrink-0" />
                              <span className="truncate">{opp.city}</span>
                            </p>
                          </div>
                        </div>

                        {/* Match Score Badge */}
                        <div className="shrink-0 flex items-center gap-1 rounded-md bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-400">
                          <Sparkles className="h-3 w-3" />
                          <span>{opp.match_score}%</span>
                        </div>
                      </div>

                      {/* Job Title */}
                      <CardTitle className="mt-2.5 min-h-[42px]">{opp.title}</CardTitle>
                    </CardHeader>

                    {/* Metadata & Tags */}
                    <div className="flex flex-col gap-2 my-1">
                      <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
                        <span className="rounded bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 text-blue-400 font-mono">
                          {opp.salary_formatted}
                        </span>
                        {opp.start_date && (
                          <span className="text-[11px] text-zinc-400 font-normal">
                            Start: {opp.start_date}
                          </span>
                        )}
                      </div>

                      {/* Tag Chips */}
                      <div className="flex flex-wrap gap-1.5">
                        {opp.tags.slice(0, 3).map((tag, idx) => (
                          <Badge key={idx} variant="default">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Card Footer */}
                    <CardFooter>
                      <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                        <span className="truncate max-w-[120px]">{opp.source_label}</span>
                        {opp.posted_date && (
                          <>
                            <span>•</span>
                            <span>{opp.posted_date}</span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="iconSm"
                          onClick={(e) => toggleFavorite(opp.id, e)}
                          className={cn(
                            "text-zinc-400 hover:text-amber-400",
                            opp.isFavorite && "text-amber-400 bg-amber-400/10"
                          )}
                          title="Merken"
                        >
                          <Bookmark className={cn("h-3.5 w-3.5", opp.isFavorite && "fill-current")} />
                        </Button>
                        <Button variant="primary" size="sm">
                          Details
                        </Button>
                      </div>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            ) : (
              /* ── Dense List View ─────────────────────────────────────────────── */
              <div className="flex flex-col rounded-xl border border-white/[0.06] bg-[#222634] overflow-hidden">
                <div className="grid grid-cols-12 gap-3 border-b border-white/[0.06] bg-[#1c202d] px-4 py-2.5 text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                  <div className="col-span-5">Beruf & Unternehmen</div>
                  <div className="col-span-2">Ort & Start</div>
                  <div className="col-span-2">Vergütung</div>
                  <div className="col-span-1 text-center">Match</div>
                  <div className="col-span-2 text-right">Aktion</div>
                </div>

                {filteredOpportunities.map((opp) => (
                  <div
                    key={opp.id}
                    onClick={() => setSelectedOpp(opp)}
                    className="grid grid-cols-12 items-center gap-3 border-b border-white/[0.04] px-4 py-3 text-xs transition-colors hover:bg-white/[0.03] cursor-pointer"
                  >
                    <div className="col-span-5 min-w-0 pr-2">
                      <p className="font-semibold text-zinc-200 truncate group-hover:text-blue-400">
                        {opp.title}
                      </p>
                      <p className="text-[11px] text-zinc-400 truncate">{opp.company}</p>
                    </div>

                    <div className="col-span-2 min-w-0 text-zinc-300">
                      <p className="truncate">{opp.city}</p>
                      {opp.start_date && (
                        <p className="text-[11px] text-zinc-400">{opp.start_date}</p>
                      )}
                    </div>

                    <div className="col-span-2 font-mono text-zinc-200">
                      {opp.salary_formatted}
                    </div>

                    <div className="col-span-1 text-center">
                      <span className="rounded bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-400">
                        {opp.match_score}%
                      </span>
                    </div>

                    <div className="col-span-2 flex items-center justify-end gap-1.5">
                      <Button
                        variant="ghost"
                        size="iconSm"
                        onClick={(e) => toggleFavorite(opp.id, e)}
                        className={cn(opp.isFavorite && "text-amber-400 bg-amber-400/10")}
                      >
                        <Bookmark className={cn("h-3.5 w-3.5", opp.isFavorite && "fill-current")} />
                      </Button>
                      <Button variant="secondary" size="sm">
                        Ansehen
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>

        {/* ── Slide-Over Opportunity Detail Drawer ────────────────────────────── */}
        {selectedOpp && (
          <aside className="w-96 shrink-0 border-l border-white/[0.08] bg-[#161922] flex flex-col justify-between p-5 overflow-y-auto animate-in slide-in-from-right duration-200">
            <div className="flex flex-col gap-4">
              {/* Drawer Header */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant="primary">{selectedOpp.source_label}</Badge>
                  {selectedOpp.posted_date && (
                    <span className="text-[11px] text-zinc-400">{selectedOpp.posted_date}</span>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="iconSm"
                  onClick={() => setSelectedOpp(null)}
                  className="text-zinc-400 hover:text-white"
                >
                  ✕
                </Button>
              </div>

              {/* Title & Company */}
              <div>
                <h2 className="text-base font-bold text-zinc-100 leading-snug">
                  {selectedOpp.title}
                </h2>
                <p className="mt-1 text-xs font-medium text-zinc-300 flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-zinc-400" />
                  <span>{selectedOpp.company}</span>
                </p>
                <p className="text-xs text-zinc-400 flex items-center gap-1.5 mt-0.5">
                  <MapPin className="h-3.5 w-3.5 text-zinc-400" />
                  <span>{selectedOpp.city}</span>
                </p>
              </div>

              {/* Quick Spec Matrix */}
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-white/[0.03] border border-white/[0.06] p-3">
                <div>
                  <span className="text-[10px] font-semibold uppercase text-zinc-400">Vergütung</span>
                  <p className="text-xs font-mono font-bold text-blue-400">{selectedOpp.salary_formatted}</p>
                </div>
                <div>
                  <span className="text-[10px] font-semibold uppercase text-zinc-400">Ausbildungsstart</span>
                  <p className="text-xs font-semibold text-zinc-200">{selectedOpp.start_date || "Keine Angabe"}</p>
                </div>
                <div>
                  <span className="text-[10px] font-semibold uppercase text-zinc-400">Match Score</span>
                  <p className="text-xs font-semibold text-emerald-400">{selectedOpp.match_score}% Passung</p>
                </div>
                <div>
                  <span className="text-[10px] font-semibold uppercase text-zinc-400">Bewerbungsart</span>
                  <p className="text-xs font-semibold text-zinc-200">E-Mail / Portal</p>
                </div>
              </div>

              {/* Description */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-zinc-300">Tätigkeitsbeschreibung</span>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {selectedOpp.description}
                </p>
              </div>

              {/* Requirements */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-zinc-300">Anforderungen & Profil</span>
                <ul className="flex flex-col gap-1 text-xs text-zinc-400">
                  {selectedOpp.requirements.map((req, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <ChevronRight className="h-3.5 w-3.5 text-blue-400 shrink-0 mt-0.5" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {selectedOpp.tags.map((t, i) => (
                  <Badge key={i} variant="default">{t}</Badge>
                ))}
              </div>
            </div>

            {/* Drawer Actions */}
            <div className="pt-4 border-t border-white/[0.08] flex flex-col gap-2 mt-6">
              <Button variant="primary" className="w-full h-9">
                <FileText className="h-4 w-4" />
                <span>Anschreiben & Bewerbung generieren</span>
              </Button>
              <Button variant="secondary" className="w-full h-8">
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Originalanzeige im Browser öffnen</span>
              </Button>
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}

export default App
