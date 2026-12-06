"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";

const stages = [
  { at: 0, label: "Коробка и паркет" },
  { at: 35, label: "Стеновые панели" },
  { at: 70, label: "Мебель и текстиль" },
  { at: 100, label: "Вечерний LED-свет" },
];

export default function Timelapse() {
  const video = useRef<HTMLVideoElement>(null);
  const [duration, setDuration] = useState(0);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");
  const stage = stages.findLast((item) => item.at <= progress) ?? stages[0];

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const seconds = video.current?.duration;
      if (seconds && Number.isFinite(seconds)) setDuration(seconds);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!playing || !duration) return;
    let frame = 0;
    function updateProgress() {
      if (!video.current) return;
      setProgress(video.current.currentTime / duration * 100);
      frame = requestAnimationFrame(updateProgress);
    }
    frame = requestAnimationFrame(updateProgress);
    return () => cancelAnimationFrame(frame);
  }, [playing, duration]);

  function seek(percent: number) {
    const player = video.current;
    if (!player || !duration) return;
    player.pause();
    player.currentTime = duration * percent / 100;
    setProgress(percent);
  }

  async function togglePlayback() {
    const player = video.current;
    if (!player || !duration) return;
    if (!player.paused) {
      player.pause();
      return;
    }
    if (player.ended) seek(0);
    try {
      await player.play();
      setError("");
    } catch {
      setError("Видео не запустилось. Попробуйте снова.");
    }
  }

  return (
    <section id="film" className="film section-pad" aria-labelledby="film-title">
      <div className="shell film-grid">
        <div className="film-heading">
          <h2 id="film-title">От бетона <em>до жизни</em></h2>
          <p>Как меняется спальня от первых работ до вечернего света.</p>
        </div>
        <div className="film-frame edge-fade">
          <video ref={video} src="/videos/timelaps.mp4" muted playsInline preload="auto" aria-label="Таймлапс сборки спальни"
            onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
            onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
            onEnded={() => { setPlaying(false); setProgress(100); }}
            onError={() => setError("Не удалось загрузить таймлапс.")} />
        </div>
        <div className="film-controls">
          <div className="film-toolbar">
            <button type="button" className="round-button film-play" aria-label={playing ? "Пауза" : "Воспроизвести таймлапс"}
              onClick={togglePlayback} disabled={!duration}>{playing ? <Pause size={20} /> : <Play size={20} />}</button>
            <div className="film-progress">
              <label className="sr-only" htmlFor="film-progress">Прогресс таймлапса</label>
              <input type="range" id="film-progress" min="0" max="100" step="0.1" value={progress}
                disabled={!duration} aria-valuetext={`${Math.round(progress)}% · ${stage.label}`}
                style={{ "--progress": `${progress}%` } as CSSProperties}
                onChange={(event) => seek(event.currentTarget.valueAsNumber)} />
            </div>
            <output className="film-percent" htmlFor="film-progress" aria-live="off">{Math.round(progress)}%</output>
          </div>
          <div className="film-chapters" aria-label="Этапы таймлапса">
            {stages.map(({ at, label }) => (
              <button type="button" key={at} onClick={() => seek(at)} disabled={!duration} aria-current={at === stage.at ? "step" : undefined}>
                <span>{at}%</span>{label}
              </button>
            ))}
          </div>
          {error && <p className="form-status" role="alert">{error}</p>}
        </div>
      </div>
    </section>
  );
}
