import { useEffect, useState } from "react";
import { CalendarDays, CheckCircle2, Headphones, Music2, Save, ShieldCheck } from "lucide-react";
import { toast } from "react-toastify";
import { usePageSettings } from "../PageSettingsContext";
import { DEFAULT_TET_COUNTDOWN_SETTINGS, saveTetCountdownSettings, subscribeTetCountdownSettings } from "../services/tetCountdownService";
import { getCanChiYear, getVietnameseZodiac } from "../utils/tet";
import { saveSitePage } from "../services/sitePageService";

export default function TetCountdownAdminPage() {
  const pageSettings = usePageSettings();
  const [form, setForm] = useState(DEFAULT_TET_COUNTDOWN_SETTINGS);
  const [saving, setSaving] = useState(false);
  useEffect(() => subscribeTetCountdownSettings(setForm, () => toast.error("Không thể tải cấu hình đếm ngược Tết")), []);
  const set = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const changeYear = value => setForm(current => {
    const previousYear = Number.parseInt(current.year, 10);
    const previousTitle = Number.isInteger(previousYear) ? `Đếm ngược Tết ${getCanChiYear(previousYear)} ${previousYear}` : "";
    const nextYear = Number.parseInt(value, 10);
    const autoTitle = Number.isInteger(nextYear) && nextYear >= 1900 && nextYear <= 2200
      ? `Đếm ngược Tết ${getCanChiYear(nextYear)} ${nextYear}`
      : current.title;
    return { ...current, year: value, title: current.title === previousTitle ? autoTitle : current.title };
  });
  const year = Number.parseInt(form.year, 10);
  const zodiac = getVietnameseZodiac(Number.isInteger(year) ? year : 2027);
  const canChi = getCanChiYear(Number.isInteger(year) ? year : 2027);

  const save = async event => {
    event.preventDefault();
    if (!Number.isInteger(year) || year < 1900 || year > 2200) return toast.warning("Năm Tết phải nằm trong khoảng 1900–2200");
    if (!form.title.trim()) return toast.warning("Vui lòng nhập tiêu đề trang");
    const parsedTargetDate = new Date(`${form.targetDate}T00:00:00Z`);
    if (Number.isNaN(parsedTargetDate.getTime()) || parsedTargetDate.toISOString().slice(0, 10) !== form.targetDate || !form.targetDate.startsWith(`${year}-`)) return toast.warning("Ngày mùng 1 Tết phải hợp lệ và thuộc năm dương lịch đã chọn");
    if (form.musicUrl && !/^https:\/\//i.test(form.musicUrl)) return toast.warning("Link nhạc phải bắt đầu bằng https://");
    setSaving(true);
    try {
      await saveTetCountdownSettings({ ...form, year });
      const page = pageSettings.getPage("tet-countdown");
      await saveSitePage({ ...page, title: form.title.trim() });
      await pageSettings.refresh();
      toast.success(`Đã lưu cấu hình Tết ${canChi} ${year}`);
    } catch (error) {
      toast.error(error.message || "Không thể lưu cấu hình");
    } finally {
      setSaving(false);
    }
  };

  return <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
    <div className="overflow-hidden rounded-3xl border border-red-200 bg-gradient-to-br from-red-800 via-red-700 to-amber-600 p-6 text-white shadow-xl shadow-red-200/40 dark:border-red-900 dark:shadow-none sm:p-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between"><div><span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold"><ShieldCheck size={15}/>SUPERADMIN</span><h1 className="mt-4 text-3xl font-black sm:text-4xl">Cấu hình trang đếm ngược Tết</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-red-100">Thiết lập năm Tết, tiêu đề, ngày mùng 1 và nhạc nền. Bật/tắt trang ở mục Quản lý trang &amp; slug.</p></div><div className="grid h-24 w-24 shrink-0 place-items-center rounded-3xl border border-amber-100/40 bg-amber-200/20 text-6xl">{zodiac.emoji}</div></div>
    </div>
    <form onSubmit={save} className="mt-6 grid gap-6 lg:grid-cols-[1fr_.8fr]">
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900 sm:p-7">
        <label className="block"><span className="field-label">Tiêu đề hiển thị</span><input className="field-input" value={form.title} onChange={event => set("title", event.target.value)} maxLength={100} placeholder="Đếm ngược Tết Đinh Mùi 2027"/></label>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label><span className="field-label">Năm Tết</span><input className="field-input" type="number" min="1900" max="2200" value={form.year} onChange={event => changeYear(event.target.value)}/></label>
          <label><span className="field-label"><CalendarDays size={16}/>Ngày mùng 1 Tết (dương lịch)</span><input className="field-input" type="date" value={form.targetDate} onChange={event => set("targetDate", event.target.value)}/></label>
        </div>
        <div className="mt-5"><label className="field-label"><Music2 size={16}/>URL nhạc Tết Cloudflare R2 (công khai)</label><input className="field-input" type="url" value={form.musicUrl} onChange={event => set("musicUrl", event.target.value)} placeholder="https://media.example.com/tet/nhac-tet.mp3"/><p className="mt-2 text-xs leading-5 text-slate-400">Tải file MP3 lên bucket Cloudflare R2 đã bật Public Access, sau đó dán URL công khai của file tại đây. Nên dùng URL HTTPS trực tiếp kết thúc bằng .mp3; không dán link trang quản trị hoặc link Google Drive.</p></div>
        <button type="submit" className="primary-button mt-7 w-full sm:w-auto" disabled={saving}><Save size={17}/>{saving ? "Đang lưu..." : "Lưu cấu hình Tết"}</button>
      </div>
      <aside className="rounded-3xl border border-amber-200 bg-gradient-to-b from-amber-50 to-red-50 p-5 dark:border-amber-900/50 dark:from-amber-950/30 dark:to-red-950/30 sm:p-7">
        <h2 className="flex items-center gap-2 font-bold text-red-800 dark:text-red-200"><CheckCircle2 size={18}/>Xem trước thông tin</h2>
        <div className="mt-5 rounded-2xl border border-red-200 bg-white p-5 text-center dark:border-red-900 dark:bg-slate-950"><div className="text-6xl">{zodiac.emoji}</div><b className="mt-3 block text-xl text-red-700 dark:text-red-300">{canChi} {Number.isInteger(year) ? year : ""}</b><span className="mt-1 block text-xs text-slate-500">{zodiac.name} · Mùng 1: {form.targetDate || "Chưa chọn"}</span></div>
        <div className="mt-5 flex items-start gap-3 rounded-2xl bg-white/80 p-4 text-sm text-slate-600 dark:bg-slate-900/70 dark:text-slate-300"><Headphones className="mt-0.5 shrink-0 text-red-600" size={19}/><span>{form.musicUrl ? "Đã nhập URL nhạc. Người dùng có thể bật/tắt nhạc ngay trên trang Tết." : "Chưa cấu hình nhạc nền. Hãy tải MP3 lên Cloudflare R2 rồi dán URL công khai tại đây."}</span></div>
        <p className="mt-5 text-xs leading-6 text-slate-500 dark:text-slate-400">Khi sang năm mới, đổi năm và ngày mùng 1, cập nhật tiêu đề; sau đó bật lại trang trong “Quản lý trang &amp; slug”. Slug có thể giữ nguyên qua các năm.</p>
      </aside>
    </form>
  </section>;
}
