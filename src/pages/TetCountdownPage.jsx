import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays, Check, ChevronRight, Flower2, Gift, Headphones,
  Pause, Play, RefreshCw, Sparkles, Volume2, VolumeX,
} from "lucide-react";
import { toast } from "react-toastify";
import { usePageSettings } from "../PageSettingsContext";
import { DEFAULT_TET_COUNTDOWN_SETTINGS, subscribeTetCountdownSettings } from "../services/tetCountdownService";
import { getCanChiYear, getVietnameseZodiac } from "../utils/tet";
import { solarToVietnameseLunar } from "../utils/vietnameseLunar";

const TIME_ZONE = "Asia/Ho_Chi_Minh";
const LOCAL_MUSIC = "/audio/nhac-tet-2027.mp3";
const GREETINGS = [
  ["Chúc năm mới bình an, sức khỏe dồi dào và mọi điều như ý.", "Xuân sang phát tài phát lộc, công việc hanh thông, vạn sự thành công.", "Chúc gia đình sum vầy, hạnh phúc và tràn ngập tiếng cười."],
  ["Chúc bạn một năm mới an khang, thịnh vượng và nhiều niềm vui.", "Tiền vào như nước, may mắn đủ đầy, khởi đầu rực rỡ.", "Chúc mọi dự định đều thuận lợi, mọi cố gắng đều được đền đáp."],
  ["Chúc phúc lộc đầy nhà, sức khỏe dẻo dai, tâm an mỗi ngày.", "Năm mới thắng lợi mới, sự nghiệp thăng hoa, cuộc sống viên mãn.", "Chúc tình thân bền chặt, bạn hiền hội ngộ, niềm vui nối dài."],
  ["Chúc một năm thuận buồm xuôi gió, đi đến đâu cũng gặp điều lành.", "Đón xuân như ý, gặt hái thành công, tài lộc gõ cửa.", "Chúc mọi thành viên trong gia đình luôn mạnh khỏe và bình an."],
  ["Chúc năm mới vạn sự hanh thông, phúc lộc và may mắn song hành.", "Công danh rộng mở, tài chính vững vàng, cuộc sống đủ đầy.", "Chúc bạn luôn giữ nụ cười, sự lạc quan và nguồn năng lượng tốt."],
  ["Chúc lộc biếc đầy sân, niềm vui đầy ngõ, hạnh phúc đầy nhà.", "Năm mới bứt phá, mục tiêu thành hiện thực, thành công rực rỡ.", "Chúc người thân yêu luôn mạnh khỏe, bình an và gặp nhiều may mắn."],
  ["Chúc một năm mới bình yên trong lòng, thuận lợi trên mọi nẻo đường.", "Tài lộc tăng tiến, công việc suôn sẻ, cuộc sống thăng hoa.", "Chúc những điều tốt đẹp nhất sẽ đến với bạn và gia đình."],
  ["Chúc xuân Đinh Mùi an vui, sung túc và viên mãn.", "Mỗi ngày đều có tin vui, mỗi hành trình đều có thành quả.", "Chúc gia đình hòa thuận, yêu thương đong đầy, phúc lộc dài lâu."],
  ["Chúc năm mới rạng rỡ, sức khỏe an khang, tài lộc dồi dào.", "Mọi cánh cửa tốt đẹp đều rộng mở, mọi ước mơ đều gần hơn.", "Chúc bạn thành công trong công việc và hạnh phúc trong cuộc sống."],
  ["Chúc ngày vía Thần Tài may mắn, tài lộc đủ đầy quanh năm.", "Khởi đầu như ý, cả năm phát đạt, bình an và thịnh vượng.", "Chúc năm mới có thêm nhiều trải nghiệm đẹp và kỷ niệm đáng nhớ."],
];

function getDateInVietnam(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function getRemaining(targetDate, now = Date.now()) {
  const target = new Date(`${targetDate}T00:00:00+07:00`).getTime();
  const distance = Math.max(0, target - now);
  return {
    days: Math.floor(distance / 86400000),
    hours: Math.floor((distance % 86400000) / 3600000),
    minutes: Math.floor((distance % 3600000) / 60000),
    seconds: Math.floor((distance % 60000) / 1000),
    arrived: distance === 0,
  };
}

function addDays(dateString, amount) {
  const date = new Date(`${dateString}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

function formatDate(dateString, options = { day: "2-digit", month: "2-digit", year: "numeric" }) {
  return new Intl.DateTimeFormat("vi-VN", { ...options, timeZone: "UTC" }).format(new Date(`${dateString}T00:00:00Z`));
}

function getRandomGreeting(dayIndex, previous = -1) {
  const options = GREETINGS[dayIndex];
  if (options.length < 2) return 0;
  let next = Math.floor(Math.random() * options.length);
  while (next === previous) next = Math.floor(Math.random() * options.length);
  return next;
}

function TimeTile({ value, label, featured = false }) {
  return <div className={`relative overflow-hidden rounded-2xl border px-2 py-4 text-center shadow-lg sm:rounded-3xl sm:px-4 sm:py-6 ${featured ? "border-amber-300/80 bg-gradient-to-b from-amber-200 to-yellow-500 text-red-950 shadow-amber-950/20" : "border-white/20 bg-white/10 text-white backdrop-blur-md"}`}>
    <span className="block font-mono text-4xl font-black tabular-nums tracking-tight sm:text-6xl lg:text-7xl">{String(value).padStart(2, "0")}</span>
    <span className="mt-2 block text-[10px] font-extrabold uppercase tracking-[.18em] opacity-80 sm:text-xs">{label}</span>
  </div>;
}

function BlossomMark({ className = "" }) {
  return <Flower2 aria-hidden="true" className={className} strokeWidth={1.25}/>;
}

function TetGoatMark({ className = "" }) {
  return <svg aria-hidden="true" viewBox="0 0 120 120" fill="none" className={className}>
    <path d="M35 43C23 34 17 23 20 13C34 16 43 25 46 39M85 43C97 34 103 23 100 13C86 16 77 25 74 39" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M28 48C22 35 12 34 8 39C10 52 18 61 31 64M92 48C98 35 108 34 112 39C110 52 102 61 89 64" stroke="currentColor" strokeWidth="5" strokeLinecap="round"/>
    <path d="M60 31C38 31 25 48 27 70C29 94 43 108 60 108C77 108 91 94 93 70C95 48 82 31 60 31Z" fill="#FFF4D6" stroke="currentColor" strokeWidth="5"/>
    <path d="M43 66C47 62 52 62 56 66M64 66C68 62 73 62 77 66" stroke="#7F1D1D" strokeWidth="5" strokeLinecap="round"/>
    <path d="M53 82C57 78 63 78 67 82C66 89 54 89 53 82Z" fill="#B91C1C"/>
    <path d="M60 88V94M48 97C55 102 65 102 72 97" stroke="#7F1D1D" strokeWidth="3.5" strokeLinecap="round"/>
    <path d="M43 36L49 26M77 36L71 26" stroke="#FBBF24" strokeWidth="5" strokeLinecap="round"/>
  </svg>;
}

export default function TetCountdownPage() {
  const pageSettings = usePageSettings();
  const [settings, setSettings] = useState(DEFAULT_TET_COUNTDOWN_SETTINGS);
  const [remaining, setRemaining] = useState(() => getRemaining(DEFAULT_TET_COUNTDOWN_SETTINGS.targetDate));
  const [today, setToday] = useState(() => getDateInVietnam());
  const [musicOn, setMusicOn] = useState(false);
  const [musicLoading, setMusicLoading] = useState(false);
  const [greetingIndexes, setGreetingIndexes] = useState(() => GREETINGS.map((_, index) => getRandomGreeting(index)));
  const audioRef = useRef(null);
  const page = pageSettings.getPage("tet-countdown");
  const year = Number(settings.year) || 2027;
  const canChi = useMemo(() => getCanChiYear(year), [year]);
  const lunarToday = useMemo(() => solarToVietnameseLunar(today), [today]);
  const todayLabel = useMemo(() => new Intl.DateTimeFormat("vi-VN", {
    timeZone: TIME_ZONE, weekday: "long", day: "2-digit", month: "2-digit", year: "numeric",
  }).format(new Date()), [today]);

  useEffect(() => subscribeTetCountdownSettings(next => setSettings(next), () => toast.error("Không thể tải cấu hình đếm ngược Tết")), []);
  useEffect(() => {
    const update = () => {
      const currentDate = getDateInVietnam();
      setToday(currentDate);
      setRemaining(getRemaining(settings.targetDate));
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [settings.targetDate]);

  const toggleMusic = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (musicOn) {
      audio.pause();
      setMusicOn(false);
      return;
    }
    try {
      setMusicLoading(true);
      await audio.play();
      setMusicOn(true);
    } catch {
      toast.error("Không phát được nhạc. Vui lòng thử lại sau khi tương tác với trang.");
    } finally {
      setMusicLoading(false);
    }
  };

  const refreshGreeting = index => setGreetingIndexes(current => current.map((value, item) =>
    item === index ? getRandomGreeting(index, value) : value
  ));
  const targetDate = settings.targetDate || DEFAULT_TET_COUNTDOWN_SETTINGS.targetDate;
  const lunarTarget = solarToVietnameseLunar(targetDate);
  const lunarTodayText = `${lunarToday.day}/${lunarToday.month}/${lunarToday.year}`;
  const targetText = formatDate(targetDate);
  const calendarDaysLeft = Math.max(0, Math.round((new Date(`${targetDate}T00:00:00Z`).getTime() - new Date(`${today}T00:00:00Z`).getTime()) / 86400000));

  return <div className="tet-countdown-page relative isolate min-h-[calc(100vh-150px)] overflow-hidden px-3 py-7 sm:px-6 sm:py-12 lg:px-8">
    <div className="tet-countdown-backdrop pointer-events-none absolute inset-0 -z-10"/>
    <div className="pointer-events-none absolute -left-20 top-24 -z-10 h-72 w-72 rounded-full border border-amber-200/20 shadow-[0_0_90px_rgba(251,191,36,.08)] sm:h-96 sm:w-96"/>
    <div className="pointer-events-none absolute -right-24 bottom-10 -z-10 h-80 w-80 rounded-full border border-amber-200/20 shadow-[0_0_90px_rgba(251,191,36,.08)] sm:h-[30rem] sm:w-[30rem]"/>
    <div className="tet-countdown-lantern tet-countdown-lantern-left pointer-events-none absolute left-5 top-20 hidden lg:block"/>
    <div className="tet-countdown-lantern tet-countdown-lantern-right pointer-events-none absolute right-5 top-36 hidden lg:block"/>
    <BlossomMark className="pointer-events-none absolute left-[7%] top-[38rem] h-16 w-16 text-amber-200/30"/>
    <BlossomMark className="pointer-events-none absolute right-[8%] top-[64rem] h-20 w-20 text-rose-200/25"/>
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-amber-200/30 bg-red-950/30 px-3 py-2 text-xs font-bold text-amber-100 backdrop-blur"><CalendarDays size={15}/>TẾT NGUYÊN ĐÁN {year}</span>
        <button type="button" onClick={toggleMusic} disabled={musicLoading} aria-pressed={musicOn} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-amber-200/40 bg-red-950/35 px-4 py-2 text-xs font-bold text-amber-50 shadow-lg backdrop-blur transition hover:bg-red-950/60 disabled:opacity-60">
          {musicOn ? <Pause size={16}/> : <Play size={16}/>} {musicLoading ? "Đang mở nhạc..." : musicOn ? "Tạm dừng nhạc" : "Phát nhạc Tết"} {musicOn ? <Volume2 size={16}/> : <VolumeX size={16}/>}
        </button>
        <audio ref={audioRef} src={LOCAL_MUSIC} loop preload="metadata" onEnded={() => setMusicOn(false)} onPause={() => setMusicOn(false)} onPlay={() => setMusicOn(true)}/>
      </div>

      <section className="relative mx-auto mt-8 max-w-5xl overflow-hidden rounded-[2rem] border border-amber-200/35 bg-gradient-to-br from-red-700/95 via-red-800/95 to-red-950/95 px-4 py-8 text-center shadow-[0_30px_90px_rgba(30,0,0,.42)] sm:mt-12 sm:rounded-[2.5rem] sm:px-10 sm:py-14 lg:px-16 lg:py-16">
        <div className="pointer-events-none absolute inset-3 rounded-[1.6rem] border border-amber-200/15 sm:inset-5 sm:rounded-[2rem]"/>
        <BlossomMark className="pointer-events-none absolute -left-3 top-7 h-20 w-20 text-amber-200/20 sm:h-28 sm:w-28"/>
        <BlossomMark className="pointer-events-none absolute -right-3 top-16 h-16 w-16 text-amber-200/20 sm:h-24 sm:w-24"/>
        <div className="relative">
          <div className="mx-auto grid h-28 w-28 place-items-center rounded-full border-2 border-amber-200/70 bg-gradient-to-br from-amber-100 via-yellow-300 to-amber-500 text-red-900 shadow-[0_0_65px_rgba(255,205,92,.42)] sm:h-36 sm:w-36">
            <TetGoatMark className="tet-goat-jump h-[5.5rem] w-[5.5rem] sm:h-28 sm:w-28"/>
          </div>
          <p className="mt-3 text-[10px] font-extrabold uppercase tracking-[.22em] text-amber-200">Linh vật năm Đinh Mùi</p>
          <p className="mt-6 text-xs font-extrabold uppercase tracking-[.28em] text-amber-200 sm:text-sm">Xuân {canChi} · Vạn sự như ý</p>
          <h1 className="mx-auto mt-3 max-w-3xl text-3xl font-black leading-tight tracking-tight text-white drop-shadow sm:text-5xl lg:text-6xl">{page?.title || settings.title || "Đếm ngược Tết Nguyên Đán Đinh Mùi"}</h1>
          <p className="mt-4 text-sm font-medium text-red-100/85 sm:text-base">Cùng đếm ngược khoảnh khắc đoàn viên và chào đón năm mới!</p>

          <div className="mx-auto mt-9 grid max-w-3xl grid-cols-2 gap-3 sm:mt-12 sm:grid-cols-4 sm:gap-4">
            <TimeTile value={remaining.days} label="Ngày" featured/>
            <TimeTile value={remaining.hours} label="Giờ"/>
            <TimeTile value={remaining.minutes} label="Phút"/>
            <TimeTile value={remaining.seconds} label="Giây"/>
          </div>
          <div className="mx-auto mt-8 flex max-w-3xl flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-2xl border border-amber-200/30 bg-red-950/30 px-4 py-3 text-xs font-semibold text-amber-100 sm:text-sm">
            <span className="inline-flex items-center gap-2"><CalendarDays size={15}/>Tết Nguyên Đán: {targetText}</span>
            <span className="hidden text-amber-200/50 sm:inline">•</span>
            <span className="inline-flex items-center gap-2"><Sparkles size={15}/>Mùng 1 âm lịch: {lunarTarget.day}/{lunarTarget.month}/{lunarTarget.year}</span>
          </div>
          <p className="mt-5 text-sm font-semibold text-amber-100 sm:text-base">
            Hôm nay: {todayLabel} (Âm lịch: {lunarTodayText})
          </p>
          <p className="mt-2 text-base font-black text-amber-200 sm:text-xl">
            {remaining.arrived ? "Tết đã đến! Chúc mừng năm mới!" : `Hôm nay còn ${calendarDaysLeft} ngày nữa đến Tết Nguyên Đán ${year}`}
          </p>
          <p className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-amber-100"><Headphones size={17}/>Nhạc nền: Tết Đong Đầy</p>
        </div>
      </section>

      <section className="mx-auto mt-7 grid max-w-5xl gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-amber-200/20 bg-red-950/25 p-5 text-center text-amber-50 backdrop-blur"><Gift className="mx-auto h-7 w-7 text-amber-300"/><b className="mt-3 block text-sm">Tài lộc như ý</b><p className="mt-1 text-xs text-red-100/70">Năm mới nhiều may mắn</p></div>
        <div className="rounded-2xl border border-amber-200/20 bg-red-950/25 p-5 text-center text-amber-50 backdrop-blur"><Sparkles className="mx-auto h-7 w-7 text-amber-300"/><b className="mt-3 block text-sm">Vạn sự hanh thông</b><p className="mt-1 text-xs text-red-100/70">Công việc thuận lợi, thành công</p></div>
        <div className="rounded-2xl border border-amber-200/20 bg-red-950/25 p-5 text-center text-amber-50 backdrop-blur"><Flower2 className="mx-auto h-7 w-7 text-amber-300"/><b className="mt-3 block text-sm">Gia đình bình an</b><p className="mt-1 text-xs text-red-100/70">Sum vầy, hạnh phúc bên nhau</p></div>
      </section>

      <section className="mx-auto mt-12 max-w-5xl">
        <div className="mb-5 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-200/30 bg-red-950/30 px-3 py-1.5 text-xs font-bold text-amber-100"><CalendarDays size={14}/>LỊCH CHÚC TẾT 2027</span>
          <h2 className="mt-3 text-2xl font-black text-white sm:text-3xl">10 ngày đầu năm – 10 lời chúc may mắn</h2>
          <p className="mt-2 text-sm text-red-100/75">Mỗi ngày có một lời chúc riêng. Bạn có thể đổi lời chúc để khám phá thêm.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-2">
          {GREETINGS.map((options, index) => {
            const date = addDays(targetDate, index);
            const selected = options[greetingIndexes[index]];
            return <article key={index} className="rounded-2xl border border-amber-200/25 bg-red-950/35 p-4 text-amber-50 shadow-lg backdrop-blur sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-amber-200/35 bg-amber-300/10 text-lg font-black text-amber-200">{index + 1}</span>
                  <div><b className="block text-sm">Mùng {index + 1} Tết</b><span className="mt-1 block text-xs text-red-100/65">{formatDate(date, { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" })}</span></div>
                </div>
                <button type="button" onClick={() => refreshGreeting(index)} aria-label={`Đổi lời chúc mùng ${index + 1}`} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-amber-200/30 text-amber-200 transition hover:bg-amber-200/10"><RefreshCw size={15}/></button>
              </div>
              <p className="mt-4 min-h-[3.5rem] text-sm leading-6 text-amber-50/95">{selected}</p>
              <div className="mt-3 flex items-center gap-2 text-[11px] font-semibold text-amber-200/70"><Check size={13}/>Lời chúc may mắn</div>
            </article>;
          })}
        </div>
      </section>
      <p className="mt-10 text-center text-[11px] font-medium tracking-wide text-amber-100/55">QLCL-DV · CHÀO XUÂN {year}</p>
    </div>
  </div>;
}
