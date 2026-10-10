import React, { useState, useEffect } from 'react'
import { Search, Loader2 } from 'lucide-react'
import { Button } from './steam-ui/button'
import { Input } from './steam-ui/input'
import { StatusDot } from './steam-ui/status-dot'
import type { Source, ScrapeJobStatus } from '../types'

interface SearchPanelProps {
  port: number
  sources: Source[]
  onSearchCompleted?: () => void
}

export function SearchPanel({ port, sources, onSearchCompleted }: SearchPanelProps) {
  const [jobTitle, setJobTitle] = useState('Fachinformatiker')
  const [city, setCity] = useState('Berlin')
  const [radiusKm, setRadiusKm] = useState('25')
  
  const [jobId, setJobId] = useState<string | null>(null)
  const [status, setStatus] = useState<ScrapeJobStatus | null>(null)
  
  // Start polling when jobId is set
  useEffect(() => {
    if (!jobId) return
    
    const interval = setInterval(async () => {
      try {
        const res = await window.backend.scrapeStatus(port, jobId)
        setStatus(res)
        
        if (['completed', 'failed', 'interrupted'].includes(res.status)) {
          clearInterval(interval)
          setJobId(null) // stop polling
          if (res.status === 'completed' && onSearchCompleted) {
            onSearchCompleted()
          }
        }
      } catch (e) {
        console.error(e)
        clearInterval(interval)
      }
    }, 2000)
    
    return () => clearInterval(interval)
  }, [jobId, port, onSearchCompleted])

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!jobTitle || !city) return
    
    try {
      setStatus({ status: 'pending', items_found: null, error_message: null })
      const res = await window.backend.scrapeTrigger(port, {
        job_title: jobTitle,
        city,
        radius_km: parseInt(radiusKm, 10) || 25,
      })
      setJobId(res.scrape_job_id)
    } catch (err) {
      console.error(err)
      setStatus({ status: 'failed', items_found: null, error_message: String(err) })
    }
  }

  const getSourceVariant = (id: string) => {
    const s = sources.find((src) => src.id === id)
    if (!s) return undefined
    if (s.health_status === "ok") return "healthy"
    if (s.health_status === "timeout") return "warning"
    if (s.health_status === "error") return "error"
    return "offline"
  }

  const isRunning = jobId !== null

  return (
    <div className="rounded-xl border border-white/[0.06] bg-[#1c202d] p-4 flex flex-col gap-4 shadow-lg shadow-black/20">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
          <Search className="h-4 w-4 text-zinc-400" />
          Neue Suche starten
        </h2>
        <div className="flex items-center gap-3 text-[11px] text-zinc-400 font-medium">
          <div className="flex items-center gap-1.5" title="Arbeitsagentur">
            <StatusDot variant={getSourceVariant('arbeitsagentur')} size="sm" />
            BA
          </div>
          <div className="flex items-center gap-1.5" title="StepStone">
            <StatusDot variant={getSourceVariant('stepstone')} size="sm" />
            STP
          </div>
          <div className="flex items-center gap-1.5" title="Ausbildung.de">
            <StatusDot variant={getSourceVariant('ausbildung_de')} size="sm" />
            AUB
          </div>
        </div>
      </div>

      <form onSubmit={handleSearch} className="grid grid-cols-[2fr_2fr_1fr_auto] gap-3 items-end">
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-semibold uppercase text-zinc-400 tracking-wider">Beruf</label>
          <Input 
            value={jobTitle} 
            onChange={(e) => setJobTitle(e.target.value)} 
            placeholder="z.B. Fachinformatiker"
            disabled={isRunning}
            className="h-9 text-xs"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-semibold uppercase text-zinc-400 tracking-wider">Ort</label>
          <Input 
            value={city} 
            onChange={(e) => setCity(e.target.value)} 
            placeholder="z.B. Berlin"
            disabled={isRunning}
            className="h-9 text-xs"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-semibold uppercase text-zinc-400 tracking-wider">Umkreis (km)</label>
          <Input 
            type="number"
            value={radiusKm} 
            onChange={(e) => setRadiusKm(e.target.value)} 
            disabled={isRunning}
            className="h-9 text-xs"
          />
        </div>
        <Button 
          type="submit" 
          variant="primary" 
          className="h-9 px-6 text-xs w-[120px]"
          disabled={isRunning || !jobTitle || !city}
        >
          {isRunning ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
              Sucht...
            </>
          ) : (
            'Scrapen'
          )}
        </Button>
      </form>

      {/* Status Area */}
      {status && (
        <div className="mt-2 text-xs">
          {status.status === 'running' || status.status === 'pending' ? (
            <div className="flex items-center justify-between text-blue-400 bg-blue-500/10 border border-blue-500/20 px-3 py-2 rounded-lg">
              <span className="flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Scraping läuft... Bitte warten.
              </span>
              <span>{status.items_found != null ? `${status.items_found} gefunden` : ''}</span>
            </div>
          ) : status.status === 'completed' ? (
            <div className="flex items-center justify-between text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 rounded-lg">
              <span>Scraping abgeschlossen!</span>
              <span className="font-semibold">{status.items_found} neue Inserate gefunden</span>
            </div>
          ) : status.status === 'failed' ? (
            <div className="flex flex-col gap-1 text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-lg">
              <span className="font-semibold">Fehler beim Scraping</span>
              <span className="text-[11px] opacity-80">{status.error_message}</span>
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
