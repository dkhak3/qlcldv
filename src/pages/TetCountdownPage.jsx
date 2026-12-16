import { useEffect, useMemo, useRef, useState } from "react";
import { Howl } from "howler";
import { CalendarDays, Pause, Play, Sparkles, Volume2, VolumeX } from "lucide-react";
import { toast } from "react-toastify";
import { usePageSettings } from "../PageSettingsContext";
import { DEFAULT_TET_COUNTDOWN_SETTINGS, subscribeTetCountdownSettings } from "../services/tetCountdownService";
import { getCanChiYear, getVietnameseZodiac } from "../utils/tet";

function getRemaining(targetDate) {
  const target = new Date(`${targetDate}T00:00:00+07:00`).getTime();
  const distance = Math.max(0, target - Date.now());
  return {
    days: Math.floor(distance / 86400000),
    hours: Math.floor((distance % 86400000) / 3600000),
    minutes: Math.floor((distance % 3600000) / 60000),
    seconds: Math.floor((distance % 60000) / 1000),
    arrived: distance === 0,
  };
}

const pad = value => String(value).padStart(2, "0");

function TimeTile({ value, label, featured = false }) {
  return <div className={`relative overflow-hidden rounded-2xl border text-center shadow-lg ${featured ? "border-amber-300/70 bg-gradient-to-b from-amber-300 to-yellow-500 text-red-950 shadow-amber-950/20" : "border-white/20 bg-white/10 text-white backdrop-blur-md"} px-2 py-4 sm:rounded-3xl sm:px-4 sm:py-6`}>
    <span className="block font-mono text-4xl font-black tabular-nums tracking-tight sm:text-6xl lg:text-7xl">{pad(value)}</span>
    <span className="mt-2 block text-[10px] font-extrabold uppercase tracking-[.18em] opacity-80 sm:text-xs">{label}</span>
    {featured && <span className="absolute -right-4 -top-4 h-12 w-12 rounded-full bg-white/20 blur-xl"/>}
  </div>;
}

export default function TetCountdownPage() {
  const pageSettings = usePageSettings();
  const [settings, setSettings] = useState(DEFAULT_TET_COUNTDOWN_SETTINGS);
  const [remaining, setRemaining] = useState(() => getRemaining(DEFAULT_TET_COUNTDOWN_SETTINGS.targetDate));
  const [musicOn, setMusicOn] = useState(false);
  const [musicLoading, setMusicLoading] = useState(false);
  const playerRef = useRef(null);
  const musicErrorShownRef = useRef(false);
  const page = pageSettings.getPage("tet-countdown");
  const zodiac = useMemo(() => getVietnameseZodiac(settings.year), [settings.year]);
  const canChi = useMemo(() => getCanChiYear(settings.year), [settings.year]);
  const audioSource = settings.musicUrl.trim();

  useEffect(() => subscribeTetCountdownSettings(next => setSettings(next), () => toast.error("Không thể tải cấu hình đếm ngược Tết")), []);
  useEffect(() => {
    setRemaining(getRemaining(settings.targetDate));
    const timer = window.setInterval(() => setRemaining(getRemaining(settings.targetDate)), 1000);
    return () => window.clearInterval(timer);
  }, [settings.targetDate]);
  useEffect(() => {
    setMusicOn(false);
    musicErrorShownRef.current = false;
    if (playerRef.current) {
      playerRef.current.stop();
      playerRef.current.unload();
      playerRef.current = null;
    }
    if (!audioSource) return undefined;

    const player = new Howl({
      src: [audioSource],
      html5: true,
      loop: true,
      preload: false,
      onplay: () => setMusicOn(true),
      onpause: () => setMusicOn(false),
      onstop: () => setMusicOn(false),
      onend: () => setMusicOn(false),
      onloaderror: () => {
        if (!musicErrorShownRef.current) {
          musicErrorShownRef.current = true;
          toast.error("Không tải được file nhạc. Hãy kiểm tra URL R2, quyền truy cập công khai và định dạng MP3.");
        }
        setMusicLoading(false);
        setMusicOn(false);
      },
      onplayerror: () => {
        if (!musicErrorShownRef.current) {
          musicErrorShownRef.current = true;
          toast.error("Trình duyệt không thể phát file nhạc. Hãy kiểm tra URL và định dạng âm thanh trên Cloudflare R2.");
        }
        setMusicLoading(false);
        setMusicOn(false);
      },
    });
    playerRef.current = player;
    return () => {
      player.stop();
      player.unload();
      if (playerRef.current === player) playerRef.current = null;
    };
  }, [audioSource]);

  const toggleMusic = () => {
    const player = playerRef.current;
    if (!player || !audioSource) return toast.info("Superadmin chưa cấu hình URL nhạc Cloudflare R2.");
    if (player.playing()) {
      player.pause();
      setMusicOn(false);
      return;
    }
    try {
      setMusicLoading(true);
      musicErrorShownRef.current = false;
      player.once("play", () => setMusicLoading(false));
      player.play();
    } catch {
      setMusicLoading(false);
      toast.error("Không thể khởi chạy trình phát. Hãy kiểm tra URL file nhạc.");
    }
  };

  return <div className="tet-countdown-page relative isolate min-h-[calc(100vh-150px)] overflow-hidden px-3 py-7 sm:px-6 sm:py-12 lg:px-8">
    <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(255,218,132,.28),transparent_48%),linear-gradient(145deg,#650b16_0%,#a30f22_46%,#5b0918_100%)]"/>
    <div className="pointer-events-none absolute -left-20 top-24 -z-10 h-72 w-72 rounded-full border border-amber-200/15 sm:h-96 sm:w-96"/>
    <div className="pointer-events-none absolute -right-24 bottom-10 -z-10 h-80 w-80 rounded-full border border-amber-200/15 sm:h-[30rem] sm:w-[30rem]"/>
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-amber-200/30 bg-red-950/30 px-3 py-2 text-xs font-bold text-amber-100 backdrop-blur"><CalendarDays size={15}/>TẾT NGUYÊN ĐÁN {settings.year}</span>
        <button type="button" onClick={toggleMusic} disabled={musicLoading} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-amber-200/40 bg-red-950/35 px-4 py-2 text-xs font-bold text-amber-50 shadow-lg backdrop-blur transition hover:bg-red-950/60 disabled:opacity-60">
          {musicOn ? <Pause size={16}/> : <Play size={16}/>} {musicLoading ? "Đang tải nhạc..." : musicOn ? "Tắt nhạc Tết" : "Bật nhạc Tết"} {musicOn ? <Volume2 size={16}/> : <VolumeX size={16}/>}
        </button>
      </div>

      <section className="relative mx-auto mt-8 max-w-5xl overflow-hidden rounded-[2rem] border border-amber-200/35 bg-gradient-to-br from-red-700/95 via-red-800/95 to-red-950/95 px-4 py-8 text-center shadow-[0_30px_90px_rgba(30,0,0,.42)] sm:mt-12 sm:rounded-[2.5rem] sm:px-10 sm:py-14 lg:px-16 lg:py-16">
        <div className="pointer-events-none absolute inset-3 rounded-[1.6rem] border border-amber-200/15 sm:inset-5 sm:rounded-[2rem]"/>
        <div className="pointer-events-none absolute -left-10 top-8 text-5xl opacity-20 sm:text-7xl">🌸</div>
        <div className="pointer-events-none absolute -right-8 top-20 text-5xl opacity-20 sm:text-7xl">🌼</div>
        <div className="relative">
          <div className="mx-auto grid h-24 w-24 place-items-center rounded-full border border-amber-200/50 bg-gradient-to-br from-amber-200 to-yellow-500 text-6xl shadow-[0_0_55px_rgba(255,205,92,.28)] sm:h-32 sm:w-32 sm:text-8xl">{zodiac.emoji}</div>
          <p className="mt-6 text-xs font-extrabold uppercase tracking-[.28em] text-amber-200 sm:text-sm">Xuân {canChi} · Vạn sự như ý</p>
          <h1 className="mx-auto mt-3 max-w-3xl text-3xl font-black leading-tight tracking-tight text-white drop-shadow sm:text-5xl lg:text-6xl">{page?.title || settings.title}</h1>
          <p className="mt-4 text-sm font-medium text-red-100/85 sm:text-base">Cùng đếm ngược khoảnh khắc đoàn viên và chào đón năm mới!</p>

          <div className="mx-auto mt-9 grid max-w-3xl grid-cols-2 gap-3 sm:mt-12 sm:grid-cols-4 sm:gap-4">
            <TimeTile value={remaining.days} label="Ngày" featured/>
            <TimeTile value={remaining.hours} label="Giờ"/>
            <TimeTile value={remaining.minutes} label="Phút"/>
            <TimeTile value={remaining.seconds} label="Giây"/>
          </div>
          <div className="mt-8 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-amber-200/30 bg-red-950/30 px-4 py-2.5 text-xs font-semibold text-amber-100 sm:text-sm"><Sparkles size={16}/>{remaining.arrived ? "Tết đã đến! Chúc mừng năm mới!" : `Mùng 1 Tết · ${settings.targetDate.split("-").reverse().join("/")}`}</div>
          <p className="mt-7 text-lg font-bold text-amber-200 sm:text-2xl">🌸 Chúc Mừng Năm Mới · An Khang Thịnh Vượng 🌸</p>
        </div>
      </section>

      <section className="mx-auto mt-6 grid max-w-5xl gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-amber-200/20 bg-red-950/25 p-4 text-center text-amber-50 backdrop-blur"><span className="text-2xl">🧧</span><b className="mt-2 block text-sm">Tài lộc như ý</b><p className="mt-1 text-xs text-red-100/70">Năm mới nhiều may mắn</p></div>
        <div className="rounded-2xl border border-amber-200/20 bg-red-950/25 p-4 text-center text-amber-50 backdrop-blur"><span className="text-2xl">🏵️</span><b className="mt-2 block text-sm">Vạn sự hanh thông</b><p className="mt-1 text-xs text-red-100/70">Công việc thuận lợi, thành công</p></div>
        <div className="rounded-2xl border border-amber-200/20 bg-red-950/25 p-4 text-center text-amber-50 backdrop-blur"><span className="text-2xl">🏮</span><b className="mt-2 block text-sm">Gia đình bình an</b><p className="mt-1 text-xs text-red-100/70">Sum vầy, hạnh phúc bên nhau</p></div>
      </section>
      <p className="mt-8 text-center text-[11px] font-medium tracking-wide text-amber-100/55">QLCL-DV · CHÀO XUÂN {settings.year}</p>
    </div>
  </div>;
}
