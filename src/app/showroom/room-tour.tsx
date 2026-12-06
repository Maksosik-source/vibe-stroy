"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight, ArrowUpRight, Plus, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { money, zones, type EstimateInput } from "@/lib/estimate";
import CursorBadge from "./cursor-badge";
import { moveTilt, resetTilt } from "./motion";

// Видео-наезд есть только для спальни: zoom-bath.mp4 / zoom-kitchen.mp4 в public/videos нет,
// поэтому остальные комнаты открываются через CSS портал-зум.
const rooms = [
  {
    zone: zones[0], image: "/images/bedroomwide.jpg", ratio: "735 / 413", video: "/videos/zoom-bedroom.mp4",
    details: [
      { x: 32, y: 34, label: "Скрытый LED-профиль", text: "Подсветка подчёркивает верхнюю кромку панелей у изголовья." },
      { x: 63, y: 52, label: "Деревянный шпон", text: "Вертикальный рисунок шпона на панелях за изголовьем." },
      { x: 48, y: 65, label: "Фактурный текстиль", text: "Плотное покрывало и мягкая обивка изголовья." },
    ],
  },
  {
    zone: zones[2], image: "/images/kitchenwide.jpg", ratio: "735 / 490", video: undefined,
    details: [
      { x: 31, y: 40, label: "Деревянные панели", text: "Панели объединяют хранение и ТВ-зону вдоль стены." },
      { x: 55, y: 51, label: "Подсветка стеллажа", text: "Скрытая лента освещает полки рядом с ТВ-зоной." },
      { x: 72, y: 57, label: "Столешница острова", text: "Тёмная рабочая поверхность продолжается вдоль кухни." },
    ],
  },
  {
    zone: zones[3], image: "/images/bathwide.jpg", ratio: "735 / 410", video: undefined,
    details: [
      { x: 30, y: 45, label: "Крупноформатный керамогранит", text: "Облицовка стен с рисунком тёмного камня." },
      { x: 51, y: 60, label: "Отдельностоящая ванна", text: "Чаша у окна с напольным смесителем." },
      { x: 73, y: 35, label: "Скрытый LED-профиль", text: "Мягкий свет по контуру зеркала и вдоль потолка." },
    ],
  },
] as const;

type Room = (typeof rooms)[number];
type RoomId = EstimateInput["rooms"][number];
const limit = (value: number) => Math.min(1, Math.max(0, value));
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function RoomView({ room, added, onBack, onAdd }: { room: Room; added: boolean; onBack: () => void; onAdd: () => void }) {
  const [dragging, setDragging] = useState(false);
  const [detail, setDetail] = useState<number | null>(null);
  const [edge, setEdge] = useState<-1 | 0 | 1>(0);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const pos = useRef(.5);
  const goal = useRef(.5);
  const frame = useRef(0);
  const gesture = useRef<{ id: number; start: number; goal: number; moved: boolean; x: number; t: number; v: number } | null>(null);

  const span = useCallback(() => Math.max(0, (track.current?.offsetWidth ?? 0) - (stage.current?.clientWidth ?? 0)), []);

  const apply = useCallback(() => {
    if (track.current) track.current.style.transform = `translate3d(${-pos.current * span()}px, 0, 0)`;
  }, [span]);

  // Инерция: камера плавно «докатывается» к целевой позиции (lerp).
  const tick = useCallback(function step() {
    const diff = goal.current - pos.current;
    if (Math.abs(diff) < .0002) {
      pos.current = goal.current;
      frame.current = 0;
    } else {
      pos.current += diff * (reducedMotion() ? 1 : .085);
      frame.current = requestAnimationFrame(step);
    }
    apply();
  }, [apply]);

  const moveTo = useCallback((value: number) => {
    goal.current = limit(value);
    setEdge(goal.current <= 0 ? -1 : goal.current >= 1 ? 1 : 0);
    if (!frame.current) frame.current = requestAnimationFrame(tick);
  }, [tick]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    apply();
    const observer = new ResizeObserver(() => { setBox({ w: el.offsetWidth, h: el.offsetHeight }); apply(); });
    observer.observe(el);
    return () => { observer.disconnect(); cancelAnimationFrame(frame.current); frame.current = 0; };
  }, [apply]);

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      setDetail(null);
      moveTo(goal.current + (event.key === "ArrowRight" ? .2 : -.2));
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [moveTo]);

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || (event.target as HTMLElement).closest("button")) return;
    gesture.current = { id: event.pointerId, start: event.clientX, goal: goal.current, moved: false, x: event.clientX, t: performance.now(), v: 0 };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = gesture.current;
    if (!drag || drag.id !== event.pointerId) return;
    if (!drag.moved && Math.abs(drag.start - event.clientX) < 4) return;
    if (!drag.moved) { drag.moved = true; setDragging(true); setDetail(null); }
    const now = performance.now();
    const dt = Math.max(1, now - drag.t);
    drag.v = drag.v * .6 + (event.clientX - drag.x) / dt * .4;
    drag.x = event.clientX;
    drag.t = now;
    const range = span();
    if (range > 0) moveTo(drag.goal + (drag.start - event.clientX) / range);
  }

  function pointerDone(event: PointerEvent<HTMLDivElement>) {
    const drag = gesture.current;
    if (!drag || drag.id !== event.pointerId) return;
    gesture.current = null;
    setDragging(false);
    const range = span();
    // Свайп с импульсом: камера продолжает движение после отпускания.
    if (drag.moved && range > 0 && performance.now() - drag.t < 80) moveTo(goal.current - drag.v * 260 / range);
  }

  // Позиции точек считаем по реальной геометрии object-cover.
  const [iw, ih] = room.ratio.split("/").map(Number);
  const ratio = iw / ih;
  const shownW = Math.max(box.w, box.h * ratio);
  const shownH = shownW / ratio;
  const offsetX = (box.w - shownW) / 2;
  const offsetY = (box.h - shownH) / 2;

  return (
    <div className="fixed inset-0 h-screen h-dvh w-screen overflow-hidden bg-[#1C1B19]">
      <div ref={stage} className="pano-stage absolute inset-0" data-dragging={dragging}
        onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerDone}
        onPointerCancel={pointerDone} onLostPointerCapture={pointerDone}>
        <div ref={track} className="absolute left-0 top-0 h-full w-[240vw] will-change-transform md:w-[150vw]">
          <Image src={room.image} alt={room.zone.label} fill unoptimized priority draggable={false} sizes="240vw" className="h-full object-cover" />
          {box.w > 0 && room.details.map(({ x, y, label }, index) => {
            const left = offsetX + shownW * x / 100;
            return (
              <button className="material-pin round-button" type="button" key={label}
                style={{ left, top: offsetY + shownH * y / 100 }} aria-label={label} aria-pressed={detail === index}
                onFocus={(event) => {
                  const pin = event.currentTarget.getBoundingClientRect();
                  const range = span();
                  if (range > 0 && (pin.left < 30 || pin.right > innerWidth - 30)) moveTo((left - (stage.current?.clientWidth ?? 0) / 2) / range);
                }}
                onClick={() => setDetail(detail === index ? null : index)}>
                <Plus size={18} />
              </button>
            );
          })}
        </div>
      </div>
      <div className="room-scrim" />

      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-3 p-4 md:px-[60px] md:pt-6">
        <button type="button" className="room-back plate pointer-events-auto" onClick={onBack}><ArrowLeft size={18} /> Вернуться к 3D-плану</button>
        <h2 id="room-title" className="room-title">{room.zone.label}</h2>
      </div>

      <button type="button" className="round-button panorama-arrow absolute left-3 top-1/2 -translate-y-1/2 md:left-[60px]" aria-label="Осмотреться влево"
        onClick={() => { setDetail(null); moveTo(goal.current - .25); }} disabled={edge === -1}><ArrowLeft size={19} /></button>
      <button type="button" className="round-button panorama-arrow absolute right-3 top-1/2 -translate-y-1/2 md:right-[60px]" aria-label="Осмотреться вправо"
        onClick={() => { setDetail(null); moveTo(goal.current + .25); }} disabled={edge === 1}><ArrowRight size={19} /></button>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 p-3 md:px-[60px] md:pb-5">
        {detail !== null && (
          <div className="material-note plate pointer-events-auto" role="status">
            <div><strong>{room.details[detail].label}</strong><p>{room.details[detail].text}</p></div>
            <button type="button" aria-label="Закрыть аннотацию" onClick={() => setDetail(null)}><X size={17} /></button>
          </div>
        )}
        <p className="panorama-hint">
          <ArrowLeft size={14} />
          <span className="hint-mouse">Потяните мышкой влево-вправо, чтобы осмотреться</span>
          <span className="hint-touch">Проведите пальцем влево или вправо, чтобы осмотреться</span>
          <ArrowRight size={14} />
        </p>
        <div className="room-spec plate pointer-events-auto">
          <div>
            <h3>Работы в этой комнате</h3>
            <ul>{room.zone.works.map((work) => <li key={work}>{work}</li>)}</ul>
          </div>
          <div>
            <p>от {money(room.zone.price)} · от {room.zone.days} дн.</p>
            <button type="button" className="button button-gold" onClick={onAdd}>
              {added ? "Перейти к смете" : "Добавить в смету"} <ArrowUpRight size={18} />
            </button>
          </div>
        </div>
      </div>
      <CursorBadge label="ТЯНУТЬ ↔" active hideOverButtons />
    </div>
  );
}

/** Полноэкранное видео-наезд. Вотермарка по краям уходит за экран из-за scale-[1.14]. */
function VideoPortal({ src, onDone, onFail }: { src: string; onDone: () => void; onFail: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const callbacks = useRef({ onDone, onFail });
  const settled = useRef(false);
  useEffect(() => { callbacks.current = { onDone, onFail }; });

  const finish = useCallback((ok: boolean) => {
    if (settled.current) return;
    settled.current = true;
    if (ok) callbacks.current.onDone(); else callbacks.current.onFail();
  }, []);

  useEffect(() => {
    const player = video.current;
    if (!player) return;
    player.playbackRate = 1.6;
    player.play().catch(() => finish(false));
    const guard = window.setTimeout(() => finish(true), 15000);
    return () => window.clearTimeout(guard);
  }, [finish]);

  return (
    <div className="fixed inset-0 z-[60] overflow-hidden bg-[#1C1B19]" aria-hidden="true">
      <video ref={video} src={src} muted playsInline autoPlay preload="auto"
        className="h-full w-full origin-center scale-[1.14] object-cover"
        onLoadedMetadata={(event) => { event.currentTarget.playbackRate = 1.6; }}
        onPlay={(event) => { event.currentTarget.playbackRate = 1.6; }}
        onEnded={() => finish(true)} onError={() => finish(false)} />
    </div>
  );
}

export default function RoomTour({ selected, onAdd }: { selected: RoomId[]; onAdd: (id: RoomId) => void }) {
  const [target, setTarget] = useState<Room | null>(null);
  const [opened, setOpened] = useState(false);
  const [transition, setTransition] = useState<"video" | "portal" | null>(null);
  const [planHover, setPlanHover] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const zoom = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const modal = dialog.current;
    if (opened && modal && !modal.open) modal.showModal();
  }, [opened]);

  // Видео остаётся под диалогом, пока комната проявляется, затем убираем.
  useEffect(() => {
    if (!opened || transition !== "video") return;
    const timer = window.setTimeout(() => setTransition(null), 700);
    return () => window.clearTimeout(timer);
  }, [opened, transition]);

  function enter(room: Room, button: HTMLButtonElement) {
    if (target) return;
    opener.current = button;
    zoom.current?.style.setProperty("--portal-origin", `${room.zone.left}% ${room.zone.top}%`);
    setTarget(room);
    setPlanHover(false);
    if (reducedMotion()) { setOpened(true); return; }
    setTransition(room.video ? "video" : "portal");
  }

  function closeRoom(goToEstimate = false) {
    dialog.current?.close();
    setOpened(false);
    setTarget(null);
    setTransition(null);
    if (goToEstimate) {
      if (window.location.hash !== "#estimate") window.history.pushState(null, "", "#estimate");
      document.getElementById("estimate")?.scrollIntoView();
      document.getElementById("estimate-title")?.focus({ preventScroll: true });
    } else {
      opener.current?.focus({ preventScroll: true });
    }
  }

  const videoDone = useCallback(() => setOpened(true), []);
  const videoFail = useCallback(() => setTransition("portal"), []);

  return (
    <section id="plan" className="tour section-pad" aria-labelledby="tour-title">
      <div className="shell tour-grid">
        <div className="tour-copy">
          <h2 id="tour-title">Войдите <em>в интерьер</em></h2>
          <p>Выберите помещение на 3D-плане и осмотритесь внутри.</p>
          <div className="tour-links">
            {rooms.map((room, index) => (
              <button type="button" key={room.zone.id} onClick={(event) => enter(room, event.currentTarget)} aria-haspopup="dialog" aria-controls="room-dialog">
                <span className="tour-index">0{index + 1}</span>{room.zone.label}<ArrowUpRight size={16} />
              </button>
            ))}
          </div>
        </div>
        <div className="plan-stage" onPointerMove={moveTilt}
          onPointerEnter={(event) => { if (event.pointerType === "mouse") setPlanHover(true); }}
          onPointerLeave={(event) => { resetTilt(event); setPlanHover(false); }}>
          <div className="plan-plane">
            <div className="portal-zoom" ref={zoom} data-zoom={transition === "portal"}
              onAnimationEnd={(event) => {
                if (event.target === event.currentTarget && event.animationName === "portal-enter" && target) setOpened(true);
              }}>
              <Image src="/images/plan.jpg" alt="Вид сверху на планировку квартиры" width={735} height={595} unoptimized />
              {rooms.map((room, index) => (
                <button type="button" key={room.zone.id} className="hotspot" aria-label={room.zone.label} aria-haspopup="dialog" aria-controls="room-dialog"
                  style={{ top: `${room.zone.top}%`, left: `${room.zone.left}%` }}
                  onClick={(event) => enter(room, event.currentTarget)}>
                  <span aria-hidden="true">0{index + 1}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <CursorBadge label="ВОЙТИ В КОМНАТУ" active={planHover && !target} />
      {transition === "video" && target?.video && <VideoPortal src={target.video} onDone={videoDone} onFail={videoFail} />}
      <dialog ref={dialog} id="room-dialog" className="room-dialog" aria-labelledby="room-title"
        onCancel={(event) => { event.preventDefault(); closeRoom(); }}>
        {opened && target && (
          <RoomView key={target.zone.id} room={target} added={selected.includes(target.zone.id)}
            onBack={() => closeRoom()} onAdd={() => { onAdd(target.zone.id); closeRoom(true); }} />
        )}
      </dialog>
    </section>
  );
}
