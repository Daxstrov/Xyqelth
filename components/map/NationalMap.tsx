/* ==========================================================================
   REPUBLIC OF XYQELTH — components/map/NationalMap.tsx
   The preserved National Atlas: minimap + full-screen map overlay.

   PRESERVATION NOTES (do not regress):
   • The map is the original hand-drawn SVG generated from
     data/national-map.ts. Enhanced 24 Dec 2026 by design: the national
     road network (trade roads, field lanes, the island ferry course)
     was added — city coordinates, borders, dossier data and every
     existing element are untouched.
   • The zoom system NEVER CSS-scales the canvas (that rasterises the SVG
     and blurs it). The canvas element is resized instead, so the SVG
     re-renders as true vectors at every zoom level — lines and text stay
     razor sharp.
   • Smart tap-versus-drag detection: a city dossier opens only when the
     gesture covered <= 8px of movement, so panning never opens dossiers.
   • Wheel zoom, drag pan, pinch zoom, double-click zoom, reset, ESC and
     the close button all behave exactly as before.
   • No external mapping service, no database dependency.
   ========================================================================== */

'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildMapSVG, findCity, CAPITAL_CROWN_SVG } from '@/data/national-map';
import { DIVISIONS } from '@/data/divisions';

const MINI_SVG = buildMapSVG(false);
const FULL_SVG = buildMapSVG(true);

const CloseIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" width="18" height="18" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

interface View {
  s: number;
  tx: number;
  ty: number;
}

export default function NationalMap() {
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [cityName, setCityName] = useState<string | null>(null);

  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<View>({ s: 1, tx: 0, ty: 0 });
  const baseRef = useRef({ w: 0, h: 0 });
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchDistRef = useRef(0);
  const dragDistRef = useRef(0);

  /* ---------- preserved geometry helpers ---------- */
  const layoutBase = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    baseRef.current.w = vp.clientWidth;
    baseRef.current.h = vp.clientHeight;
  }, []);

  const clampPan = useCallback(() => {
    const { w } = baseRef.current;
    if (!w) return;
    const v = viewRef.current;
    const minX = Math.min(0, baseRef.current.w - baseRef.current.w * v.s);
    const minY = Math.min(0, baseRef.current.h - baseRef.current.h * v.s);
    const maxX = Math.max(0, baseRef.current.w - baseRef.current.w * v.s);
    const maxY = Math.max(0, baseRef.current.h - baseRef.current.h * v.s);
    v.tx = Math.max(minX, Math.min(maxX, v.tx));
    v.ty = Math.max(minY, Math.min(maxY, v.ty));
  }, []);

  const apply = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !baseRef.current.w) return;
    const v = viewRef.current;
    canvas.style.width = Math.round(baseRef.current.w * v.s) + 'px';
    canvas.style.height = Math.round(baseRef.current.h * v.s) + 'px';
    canvas.style.transform = 'translate(' + v.tx + 'px,' + v.ty + 'px)';
  }, []);

  const zoomAt = useCallback(
    (cx: number, cy: number, factor: number) => {
      const v = viewRef.current;
      const ns = Math.max(1, Math.min(8, v.s * factor));
      const k = ns / v.s;
      v.tx = cx - (cx - v.tx) * k;
      v.ty = cy - (cy - v.ty) * k;
      v.s = ns;
      clampPan();
      apply();
    },
    [clampPan, apply]
  );

  const resetView = useCallback(() => {
    viewRef.current = { s: 1, tx: 0, ty: 0 };
    apply();
  }, [apply]);

  /* ---------- open / close ---------- */
  const openAtlas = useCallback(() => {
    setCityName(null);
    setOverlayOpen(true);
    document.body.classList.add('map-open');
    // layout after the overlay is in the DOM
    requestAnimationFrame(() => {
      layoutBase();
      resetView();
    });
  }, [layoutBase, resetView]);

  const closeAtlas = useCallback(() => {
    setOverlayOpen(false);
    document.body.classList.remove('map-open');
  }, []);

  /* ---------- pointer / wheel / keyboard controls (preserved) ---------- */
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp || !overlayOpen) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = vp.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.18 : 1 / 1.18);
    };

    const onPointerDown = (e: PointerEvent) => {
      try {
        vp.setPointerCapture(e.pointerId);
      } catch {
        /* synthetic or detached pointer */
      }
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      dragDistRef.current = 0;
      vp.classList.add('is-grabbing');
      if (pointersRef.current.size === 2) {
        const p = [...pointersRef.current.values()];
        pinchDistRef.current = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const prev = pointersRef.current.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointersRef.current.size === 1) {
        dragDistRef.current += Math.abs(dx) + Math.abs(dy);
        const v = viewRef.current;
        v.tx += dx;
        v.ty += dy;
        clampPan();
        apply();
      } else if (pointersRef.current.size === 2) {
        const p = [...pointersRef.current.values()];
        const dist = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
        if (pinchDistRef.current > 0) {
          const mid = { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 };
          const r = vp.getBoundingClientRect();
          zoomAt(mid.x - r.left, mid.y - r.top, dist / pinchDistRef.current);
        }
        pinchDistRef.current = dist;
      }
    };

    const release = (e: PointerEvent) => {
      pointersRef.current.delete(e.pointerId);
      pinchDistRef.current = 0;
      if (!pointersRef.current.size) vp.classList.remove('is-grabbing');
    };

    const onDblClick = (e: MouseEvent) => {
      const r = vp.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, 1.6);
    };

    /* tap a city -> dossier (ignored when the tap was actually a drag) */
    const onClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      const g = target?.closest ? target.closest('g.map-city') : null;
      if (g && dragDistRef.current <= 8) {
        const city = (g as HTMLElement).dataset.city;
        if (city) setCityName(city);
      }
    };

    vp.addEventListener('wheel', onWheel, { passive: false });
    vp.addEventListener('pointerdown', onPointerDown);
    vp.addEventListener('pointermove', onPointerMove);
    vp.addEventListener('pointerup', release);
    vp.addEventListener('pointercancel', release);
    vp.addEventListener('dblclick', onDblClick);
    vp.addEventListener('click', onClick);

    const onResize = () => {
      if (!overlayOpen) return;
      layoutBase();
      clampPan();
      apply();
    };
    window.addEventListener('resize', onResize);

    return () => {
      vp.removeEventListener('wheel', onWheel);
      vp.removeEventListener('pointerdown', onPointerDown);
      vp.removeEventListener('pointermove', onPointerMove);
      vp.removeEventListener('pointerup', release);
      vp.removeEventListener('pointercancel', release);
      vp.removeEventListener('dblclick', onDblClick);
      vp.removeEventListener('click', onClick);
      window.removeEventListener('resize', onResize);
    };
  }, [overlayOpen, zoomAt, clampPan, apply, layoutBase]);

  /* ESC: close the dossier first, then the map */
  useEffect(() => {
    if (!overlayOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (cityName) {
        setCityName(null);
        return;
      }
      closeAtlas();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [overlayOpen, cityName, closeAtlas]);

  const found = cityName ? findCity(cityName) : null;
  const zoomControlsCenter = () => {
    const vp = viewportRef.current;
    if (!vp) return;
    const r = vp.getBoundingClientRect();
    return { x: r.width / 2, y: r.height / 2 };
  };

  const divisionGrid = useMemo(
    () => (
      <div className="division-grid">
        {DIVISIONS.map((st) => (
          <div key={st.id} className={'card division-card' + (st.isCapital ? ' is-capital' : '')}>
            <div className="division-top">
              <p className="division-name">{st.name}</p>
              <span className="role-tag">{st.type.toUpperCase()}</span>
            </div>
            <p className="division-meta">CAPITAL · {st.capital.toUpperCase()}</p>
            <p className="division-meta">
              {st.cityCount}
              {st.cityCount === 1 ? ' CITY' : ' CITIES'} · {st.cityNames.join(', ')}
            </p>
          </div>
        ))}
      </div>
    ),
    []
  );

  return (
    <>
      {/* minimap + CTA — opens the full-screen map */}
      <div className="card atlas-card">
        <div
          className="atlas-mini"
          role="button"
          aria-label="Open the full-screen map of Xyqelth"
          tabIndex={0}
          onClick={openAtlas}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') openAtlas();
          }}
          dangerouslySetInnerHTML={{ __html: MINI_SVG }}
        />
        <div className="atlas-cta">
          <button type="button" className="btn btn-primary btn-block" onClick={openAtlas}>
            VIEW MAP <span className="arrow">→</span>
          </button>
          <p className="atlas-note">
            Opens the full-screen map — zoom, pan and explore every state and city of the Republic.
          </p>
        </div>
      </div>

      {/* full-screen national map overlay */}
      {overlayOpen && (
        <div className="map-overlay">
          <div className="map-topbar">
            <div className="map-titles">
              <p className="map-title">MAP OF THE REPUBLIC</p>
              <p className="map-sub">REPUBLIC OF XYQELTH · SIX STATES · ONE CAPITAL TERRITORY</p>
            </div>
            <button
              type="button"
              className="map-close"
              onClick={closeAtlas}
              onPointerUp={(e) => {
                /* Touch: the synthesized click can mis-target fixed
                   overlays on a scrolled page — close on pointerup. */
                if (e.pointerType !== 'mouse') closeAtlas();
              }}
              onTouchEnd={(e) => {
                /* Third belt: touchend is universal and always targets
                   the element the finger left. (Topbar button only — the
                   city-panel close stays click/pointer-only so map pans
                   releasing over it never close the panel.) */
                e.stopPropagation();
                closeAtlas();
              }}
              aria-label="Close the map"
            >
              {CloseIcon}
            </button>
          </div>
          <div className="map-viewport" ref={viewportRef}>
            <div
              className="map-canvas"
              ref={canvasRef}
              dangerouslySetInnerHTML={{ __html: FULL_SVG }}
            />
            {/* city dossier panel */}
            {found && (
              <div className="city-panel">
                <button
                  type="button"
                  className="city-panel-close"
                  onClick={() => setCityName(null)}
                  onPointerUp={(e) => {
                    if (e.pointerType !== 'mouse') setCityName(null);
                  }}
                  aria-label="Close city details"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" width="14" height="14" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
                <div className="cp-head">
                  <div>
                    <p className="cp-kicker">
                      {found.st.name} · {found.st.type.toUpperCase()}
                      {found.c.capital ? ' · SEAT OF THE REPUBLIC' : ''}
                    </p>
                    <p className="cp-name">{found.c.n}</p>
                  </div>
                  {found.c.capital && (
                    <span dangerouslySetInnerHTML={{ __html: CAPITAL_CROWN_SVG }} />
                  )}
                </div>
                <span className="role-tag">{found.c.tag}</span>
                <div className="cp-rows">
                  <div className="cp-row">
                    <p className="cp-k">FOUNDED</p>
                    <p className="cp-v">{found.c.founded}</p>
                  </div>
                  <div className="cp-row">
                    <p className="cp-k">DISTRICTS</p>
                    <p className="cp-v">{found.c.districts.join(' · ')}</p>
                  </div>
                  <div className="cp-row">
                    <p className="cp-k">LANDMARK</p>
                    <p className="cp-v">{found.c.landmark}</p>
                  </div>
                </div>
                <p className="cp-note">{found.c.note}</p>
              </div>
            )}
            <div className="map-controls">
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => {
                  const c = zoomControlsCenter();
                  if (c) zoomAt(c.x, c.y, 1.5);
                }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" width="20" height="20" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </button>
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => {
                  const c = zoomControlsCenter();
                  if (c) zoomAt(c.x, c.y, 1 / 1.5);
                }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" width="20" height="20" aria-hidden="true">
                  <path d="M5 12h14" />
                </svg>
              </button>
              <button type="button" aria-label="Reset the map" onClick={resetView}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="20" height="20" aria-hidden="true">
                  <path d="M3 12a9 9 0 1 0 3-6.7" />
                  <path d="M3 4v5h5" />
                </svg>
              </button>
            </div>
            <p className="map-hint">SCROLL TO ZOOM · DRAG TO PAN · TAP A CITY FOR DETAILS</p>
          </div>
        </div>
      )}

      {/* The Seven Divisions directory — preserved */}
      {divisionGrid}
    </>
  );
}
