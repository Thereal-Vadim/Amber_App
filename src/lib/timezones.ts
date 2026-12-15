export type TimezoneOption = {
  id: string;
  label: string;
  offset: string;
};

const legacyMap: Record<string, string> = {
  "Москва": "Europe/Moscow",
  "Калининград": "Europe/Kaliningrad",
  "Самара": "Europe/Samara",
  "Екатеринбург": "Asia/Yekaterinburg",
  "Новосибирск": "Asia/Novosibirsk",
  "Владивосток": "Asia/Vladivostok",
};

export function detectSystemTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Moscow";
  } catch {
    return "Europe/Moscow";
  }
}

export function normalizeTimezoneId(value?: string): string {
  if (!value) return detectSystemTimezone();
  return legacyMap[value] ?? value;
}

function getUtcOffset(timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "shortOffset",
    }).formatToParts(new Date());
    const raw = parts.find((p) => p.type === "timeZoneName")?.value ?? "GMT";
    return raw.replace("GMT", "UTC");
  } catch {
    return "UTC";
  }
}

function getLocalizedCity(timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat("ru-RU", {
      timeZone,
      timeZoneName: "longGeneric",
    }).formatToParts(new Date());
    const generic = parts.find((p) => p.type === "timeZoneName")?.value;
    const city = timeZone.split("/").pop()?.replace(/_/g, " ") ?? timeZone;
    return generic && !generic.startsWith("GMT") ? `${city} ·${generic}` : city;
  } catch {
    return timeZone.split("/").pop()?.replace(/_/g, " ") ?? timeZone;
  }
}

export function formatTimezoneLabel(value?: string): string {
  const id = normalizeTimezoneId(value);
  const city = id.split("/").pop()?.replace(/_/g, " ") ?? id;
  return `${city} (${getUtcOffset(id)})`;
}

let cachedZones: TimezoneOption[] | null = null;

export function getAllWorldTimezones(): TimezoneOption[] {
  if (cachedZones) return cachedZones;
  let ids: string[] = [];
  try {
    if (typeof Intl !== "undefined" && "supportedValuesOf" in Intl) {
      ids = (Intl as unknown as { supportedValuesOf: (key: string) => string[] }).supportedValuesOf("timeZone");
    }
  } catch {
    ids = [];
  }
  if (!ids.length) {
    ids = [
      "Europe/Prague", "Europe/London", "Europe/Paris", "Europe/Berlin", "Europe/Madrid",
      "Europe/Rome", "Europe/Warsaw", "Europe/Kyiv", "Europe/Istanbul", "Europe/Moscow",
      "Europe/Kaliningrad", "Europe/Samara", "Asia/Yekaterinburg", "Asia/Novosibirsk",
      "Asia/Vladivostok", "Asia/Dubai", "Asia/Almaty", "Asia/Tashkent", "Asia/Bangkok",
      "Asia/Tokyo", "Asia/Seoul", "Asia/Shanghai", "America/New_York", "America/Chicago",
      "America/Denver", "America/Los_Angeles", "America/Toronto", "America/Sao_Paulo",
      "Australia/Sydney", "Pacific/Auckland",
    ];
  }
  cachedZones = ids.map((id) => {
    const offset = getUtcOffset(id);
    const desc = getLocalizedCity(id);
    return {
      id,
      offset,
      label: `${desc} (${offset})`,
    };
  });
  return cachedZones;
}
