import React, { useState, useEffect, useRef } from "react";

export default function TeleprompterApp() {
  const [script, setScript] = useState(
    `Good morning and welcome.

This is your teleprompter demo.

Paste your own script in the editor, adjust the speed and font size, then press Play.

Try different speeds until your speaking pace feels natural.

Have a great recording session.`
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(80);
  const [fontSize, setFontSize] = useState(34);
  const [mirror, setMirror] = useState(false);
  const [offset, setOffset] = useState(0);
  const [progress, setProgress] = useState(0);

  const wrapperRef = useRef(null);
  const containerRef = useRef(null);
  const lastTimeRef = useRef(null);
  const holdIntervalRef = useRef(null);

  useEffect(() => {
    if (!isPlaying) {
      return;
    }

    const interval = setInterval(() => {
      const wrapper = wrapperRef.current;
      const container = containerRef.current;
      if (!wrapper || !container) {
        return;
      }

      const stepMs = 16;
      const pixelsPerSecond = speed;
      const pixelsPerMillisecond = pixelsPerSecond / 1000;
      const delta = pixelsPerMillisecond * stepMs;

      setOffset((prev) => {
        const next = prev - delta;

        const rawMaxScroll = wrapper.offsetHeight - container.offsetHeight;
        const maxScroll = Math.max(0, rawMaxScroll);

        if (next < -maxScroll - 40) {
          setIsPlaying(false);
          setProgress(100);
          return -maxScroll - 40;
        }

        if (maxScroll > 0) {
          const percent = Math.min(100, Math.max(0, (-next / maxScroll) * 100));
          setProgress(percent);
        } else {
          const pseudoPercent = Math.min(100, Math.max(0, (-next / 40) * 100));
          setProgress(pseudoPercent);
        }

        return next;
      });
    }, 16);

    return () => clearInterval(interval);
  }, [isPlaying, speed]);

  function handlePlay() {
    setIsPlaying(true);
  }

  function handlePause() {
    setIsPlaying(false);
  }

  function handleReset() {
    setIsPlaying(false);
    setOffset(0);
    setProgress(0);
  }

  function moveBy(delta) {
    const wrapper = wrapperRef.current;
    const container = containerRef.current;
    if (!wrapper || !container) {
      return;
    }

    const rawMaxScroll = wrapper.offsetHeight - container.offsetHeight;
    const maxScroll = Math.max(0, rawMaxScroll);

    setOffset((prev) => {
      let next = prev + delta;

      if (delta < 0) {
        // Fast forward: move further into the script
        next = Math.max(next, -maxScroll - 40);
      } else {
        // Rewind: do not go past the beginning
        next = Math.min(next, 0);
      }

      if (maxScroll > 0) {
        const percent = Math.min(100, Math.max(0, (-next / maxScroll) * 100));
        setProgress(percent);
      } else {
        const pseudoPercent = Math.min(100, Math.max(0, (-next / 40) * 100));
        setProgress(pseudoPercent);
      }

      return next;
    });
  }

  function handleRewind() {
    moveBy(100);
  }

  function handleFastForward() {
    moveBy(-100);
  }

  function startHold(direction) {
    // Holding should override normal play
    setIsPlaying(false);

    const step = 5; // smaller step for a smooth, slow hold movement
    const delta = direction === "rewind" ? step : -step;

    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
    }

    holdIntervalRef.current = setInterval(() => {
      moveBy(delta);
    }, 30);
  }

  function stopHold() {
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  }

  function updateSpeedUiLabel(value) {
    if (value < 40) return "Slow";
    if (value > 140) return "Fast";
    return "Medium";
  }

  const speedMode = updateSpeedUiLabel(speed);

  const scriptText = script.trim() ||
    "Type your script in the editor to start using the teleprompter.";

  return (
    <div className="w-full h-full min-h-screen bg-slate-950 text-slate-50 flex flex-col">
      <header className="w-full px-5 py-3 border-b border-slate-800 bg-gradient-to-r from-slate-900 to-slate-950 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-2xl bg-blue-600 flex items-center justify-center text-xs font-semibold shadow-lg shadow-blue-500/40">
            TP
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-wide uppercase text-slate-100">
              Studio Teleprompter
            </h1>
            <p className="text-[11px] text-slate-400">
              Paste your script, set your speed, then press Play
            </p>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col md:flex-row min-h-0">
        {/* Left panel */}
        <section className="md:w-[40%] border-b md:border-b-0 md:border-r border-slate-800 bg-slate-950/80 backdrop-blur-sm p-3 flex flex-col gap-2">
          {/* Controls */}
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <button
              onClick={handlePlay}
              disabled={isPlaying}
              className="px-3 py-1.5 rounded-full text-xs font-medium bg-blue-600 text-white shadow-sm shadow-blue-500/40 disabled:opacity-50 disabled:cursor-default flex items-center gap-1"
            >
              <span>▶</span>
              <span>Play</span>
            </button>
            <button
              onClick={handlePause}
              disabled={!isPlaying}
              className="px-3 py-1.5 rounded-full text-xs font-medium bg-slate-800 text-slate-100 border border-slate-700 disabled:opacity-50 disabled:cursor-default flex items-center gap-1"
            >
              <span>⏸</span>
              <span>Pause</span>
            </button>
            <button
              onClick={handleReset}
              className="px-3 py-1.5 rounded-full text-xs font-medium bg-slate-900 text-slate-100 border border-slate-700 flex items-center gap-1"
            >
              <span>⟲</span>
              <span>Reset</span>
            </button>
            <button
              onClick={handleRewind}
              onMouseDown={() => startHold("rewind")}
              onMouseUp={stopHold}
              onMouseLeave={stopHold}
              onTouchStart={(e) => {
                e.preventDefault();
                startHold("rewind");
              }}
              onTouchEnd={stopHold}
              className="px-3 py-1.5 rounded-full text-xs font-medium bg-slate-900 text-slate-100 border border-slate-700 flex items-center gap-1"
            >
              <span>⏪</span>
              <span>Rewind</span>
            </button>
            <button
              onClick={handleFastForward}
              onMouseDown={() => startHold("forward")}
              onMouseUp={stopHold}
              onMouseLeave={stopHold}
              onTouchStart={(e) => {
                e.preventDefault();
                startHold("forward");
              }}
              onTouchEnd={stopHold}
              className="px-3 py-1.5 rounded-full text-xs font-medium bg-slate-900 text-slate-100 border border-slate-700 flex items-center gap-1"
            >
              <span>⏩</span>
              <span>Forward</span>
            </button>

            <div className="flex items-center gap-1 ml-1">
              <span className="text-slate-400">Speed</span>
              <input
                type="range"
                min={10}
                max={200}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-28"
              />
              <span className="tabular-nums text-slate-100">{speed}</span>
              <span className="text-slate-500">px s</span>
            </div>

            <div className="flex items-center gap-1">
              <span className="text-slate-400">Font</span>
              <input
                type="range"
                min={18}
                max={72}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="w-24"
              />
              <span className="tabular-nums text-slate-100">{fontSize}</span>
              <span className="text-slate-500">px</span>
            </div>

            <label className="inline-flex items-center gap-1 ml-auto text-slate-300">
              <input
                type="checkbox"
                checked={mirror}
                onChange={(e) => setMirror(e.target.checked)}
                className="rounded border-slate-600"
              />
              <span>Mirror for glass</span>
            </label>
          </div>

          {/* Speed gauge */}
          <div className="mt-2 space-y-1">
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span className="tracking-[0.18em] text-slate-500">
                SPEED GAUGE
              </span>
              <span className="px-1.5 py-0.5 rounded-full border border-slate-700 text-[10px] text-slate-200 bg-slate-900/70">
                {speedMode}
              </span>
            </div>
            <div className="relative w-full h-2 rounded-full bg-gradient-to-r from-slate-900 to-slate-950 border border-slate-800 overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-400 via-amber-300 to-red-400 transition-all"
                style={{ width: `${((speed - 10) / (200 - 10)) * 100}%` }}
              />
              <div className="absolute inset-0 pointer-events-none flex justify-between">
                <span className="w-px h-2 bg-slate-500/60" />
                <span className="w-px h-2 bg-slate-500/60" />
                <span className="w-px h-2 bg-slate-500/60" />
              </div>
            </div>
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>Slow</span>
              <span>Medium</span>
              <span>Fast</span>
            </div>
          </div>

          {/* Script editor */}
          <div className="mt-2 flex-1 min-h-[140px]">
            <textarea
              value={script}
              onChange={(e) => setScript(e.target.value)}
              className="w-full h-full min-h-[140px] resize-none rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs text-slate-100 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/60"
              placeholder="Enter your script here. Each new line becomes a new paragraph."
            />
          </div>

          {/* Status bar */}
          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
            <span>
              <span className="font-semibold text-slate-200 mr-1">Status</span>
              {isPlaying ? "Playing" : "Paused"}
            </span>
            <span>
              <span className="font-semibold text-slate-200 mr-1">Progress</span>
              {progress.toFixed(0)} percent
            </span>
          </div>
        </section>

        {/* Right teleprompter window */}
        <section className="flex-1 bg-slate-950 flex items-center justify-center p-3">
          <div className="w-full max-w-5xl aspect-video rounded-3xl border border-slate-800 bg-gradient-to-b from-slate-950 to-black shadow-[0_30px_90px_rgba(0,0,0,0.9)] overflow-hidden relative">
            <div className="absolute inset-7 md:inset-8 overflow-hidden" ref={containerRef}>
              <div
                ref={wrapperRef}
                className={`absolute left-0 right-0 pb-28 will-change-transform ${
                  mirror ? "-scale-x-100" : ""
                }`}
                style={{ transform: `translateY(${offset}px)` }}
              >
                <div
                  className="max-w-3xl mx-auto text-center text-slate-50 drop-shadow-[0_0_25px_rgba(0,0,0,0.8)]"
                  style={{ fontSize: `${fontSize}px`, lineHeight: 1.4 }}
                >
                  {scriptText}
                </div>
              </div>
            </div>
            {/* Center line */}
            <div className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-slate-100/80 to-transparent pointer-events-none" />
            {/* Vignette */}
            <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_top,_rgba(15,23,42,0.9),_transparent_55%),linear-gradient(to_bottom,_rgba(0,0,0,0.95),_transparent_30%),linear-gradient(to_top,_rgba(0,0,0,0.92),_transparent_30%)]" />
          </div>
        </section>
      </main>
    </div>
  );
}
