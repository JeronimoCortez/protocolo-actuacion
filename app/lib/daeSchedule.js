import { useEffect, useState } from "react";

// Horario de atención de DAE Central. days usa la numeración de Date#getDay (0 = domingo … 6 = sábado).
// Lunes a viernes: CONFIRMAR con el equipo.
export const DAE_SCHEDULE = { days: [1, 2, 3, 4, 5], open: "08:00", close: "17:00" };

const DAE_TIME_ZONE = "America/Argentina/Mendoza";
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

// "08:00" → "8:00"
export function formatScheduleTime(time) {
  const [hours, minutes] = time.split(":");
  return `${Number(hours)}:${minutes}`;
}

export const DAE_OPEN_LABEL = formatScheduleTime(DAE_SCHEDULE.open);
export const DAE_SCHEDULE_LABEL = `${DAE_OPEN_LABEL} a ${formatScheduleTime(DAE_SCHEDULE.close)} hs`;

export function isDaeOpen(date, schedule = DAE_SCHEDULE) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: DAE_TIME_ZONE,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const part = (type) => parts.find((item) => item.type === type)?.value;

  const day = WEEKDAYS.indexOf(part("weekday"));
  const minutes = Number(part("hour")) * 60 + Number(part("minute"));

  return schedule.days.includes(day) && minutes >= toMinutes(schedule.open) && minutes < toMinutes(schedule.close);
}

// Estado de DAE calculado en el cliente: null hasta hidratar (así no difiere del HTML del servidor), luego se actualiza cada minuto.
export function useDaeStatus() {
  const [isOpen, setIsOpen] = useState(null);

  useEffect(() => {
    const update = () => setIsOpen(isDaeOpen(new Date()));
    update();
    const intervalId = window.setInterval(update, 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  return isOpen;
}
