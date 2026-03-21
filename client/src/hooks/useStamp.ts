import { useState, useEffect, useCallback } from "react";

const STAMP_COUNT_KEY = "kodomo_stamp_count";
const STAMP_UUID_KEY = "kodomo_stamp_uuid";
const STAMP_LAST_DATE_KEY = "kodomo_stamp_last_date";

function generateUUID(): string {
  return crypto.randomUUID?.() ?? 
    "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
}

function getTodayString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function useStamp() {
  const [stampCount, setStampCount] = useState<number>(0);
  const [uuid, setUuid] = useState<string>("");
  const [canStampToday, setCanStampToday] = useState<boolean>(true);

  useEffect(() => {
    // Initialize UUID
    let storedUuid = localStorage.getItem(STAMP_UUID_KEY);
    if (!storedUuid) {
      storedUuid = generateUUID();
      localStorage.setItem(STAMP_UUID_KEY, storedUuid);
    }
    setUuid(storedUuid);

    // Initialize stamp count
    const storedCount = localStorage.getItem(STAMP_COUNT_KEY);
    setStampCount(storedCount ? parseInt(storedCount, 10) : 0);

    // Check if already stamped today
    const lastDate = localStorage.getItem(STAMP_LAST_DATE_KEY);
    const today = getTodayString();
    setCanStampToday(lastDate !== today);
  }, []);

  const addStamp = useCallback((): { success: boolean; message: string } => {
    const today = getTodayString();
    const lastDate = localStorage.getItem(STAMP_LAST_DATE_KEY);

    if (lastDate === today) {
      return { success: false, message: "本日はすでにスタンプを受け取っています" };
    }

    const currentCount = parseInt(localStorage.getItem(STAMP_COUNT_KEY) || "0", 10);
    const newCount = currentCount + 1;

    localStorage.setItem(STAMP_COUNT_KEY, String(newCount));
    localStorage.setItem(STAMP_LAST_DATE_KEY, today);

    setStampCount(newCount);
    setCanStampToday(false);

    return { success: true, message: "スタンプを受け取りました！" };
  }, []);

  const resetStamps = useCallback(() => {
    localStorage.setItem(STAMP_COUNT_KEY, "0");
    localStorage.removeItem(STAMP_LAST_DATE_KEY);
    setStampCount(0);
    setCanStampToday(true);
  }, []);

  return {
    stampCount,
    uuid,
    canStampToday,
    addStamp,
    resetStamps,
  };
}
