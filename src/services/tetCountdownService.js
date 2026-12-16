import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { firestore } from "../lib/firebaseClient";
import { writeAuditLog } from "./auditLogService";

const SETTINGS_REF = () => doc(firestore, "site_pages", "_tet_countdown");

export const DEFAULT_TET_COUNTDOWN_SETTINGS = {
  year: 2027,
  title: "Đếm ngược Tết Đinh Mùi 2027",
  targetDate: "2027-02-06",
  musicUrl: "",
};

function normalizeSettings(value = {}) {
  const parsedYear = Number.parseInt(value.year, 10);
  const year = Number.isInteger(parsedYear) && parsedYear >= 1900 && parsedYear <= 2200 ? parsedYear : 2027;
  const targetDate = String(value.targetDate || "");
  const parsedDate = new Date(`${targetDate}T00:00:00Z`);
  const validDate = targetDate.length === 10
    && targetDate[4] === "-"
    && targetDate[7] === "-"
    && !Number.isNaN(parsedDate.getTime())
    && parsedDate.toISOString().slice(0, 10) === targetDate
    && targetDate.startsWith(`${year}-`);
  return {
    year,
    title: String(value.title || DEFAULT_TET_COUNTDOWN_SETTINGS.title).trim(),
    targetDate: validDate ? targetDate : DEFAULT_TET_COUNTDOWN_SETTINGS.targetDate,
    musicUrl: String(value.musicUrl || "").trim(),
  };
}

export function subscribeTetCountdownSettings(onValue, onError) {
  if (!firestore) {
    onValue(DEFAULT_TET_COUNTDOWN_SETTINGS);
    return () => {};
  }
  return onSnapshot(SETTINGS_REF(), snapshot => {
    onValue(normalizeSettings(snapshot.exists() ? snapshot.data() : DEFAULT_TET_COUNTDOWN_SETTINGS));
  }, onError);
}

export async function saveTetCountdownSettings(settings) {
  if (!firestore) throw new Error("Firebase chưa được cấu hình");
  const normalized = normalizeSettings(settings);
  await setDoc(SETTINGS_REF(), {
    key: "_tet_countdown",
    ...normalized,
    hidden: true,
    updatedAt: serverTimestamp(),
  }, { merge: true });
  void writeAuditLog({
    action: "update",
    entityType: "tet_countdown",
    entityId: "_tet_countdown",
    label: normalized.title,
    details: { year: normalized.year, targetDate: normalized.targetDate, hasMusic: Boolean(normalized.musicUrl) },
  });
  return normalized;
}
