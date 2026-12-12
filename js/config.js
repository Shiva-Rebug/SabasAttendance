// One Sabas Employee Attendance System - Shared Client Configuration
// Safe for public static hosting (uses only public project URL + anon key; protected by strict PostgreSQL & Storage RLS)
window.ONE_SABAS_CONFIG = {
  SUPABASE_URL: "https://nxyamobakpkzplwljrlx.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im54eWFtb2Jha3BrenBsd2xqcmx4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcwOTA2OTYsImV4cCI6MjExMjY2NjY5Nn0.8HlSDac3O5Y0pM9RrlcxYZAksqYCEY-wP8KH1qw_Qtk",
  BOSS_WHATSAPP: "60177489628",
  BOSS_EMAIL_DOMAIN: "onesabas.com",
  TIMEZONE: "Asia/Kuala_Lumpur"
};

window.OneSabas = (function () {
  const cfg = window.ONE_SABAS_CONFIG;

  function createAnonClient() {
    return window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
        storageKey: "onesabas-anon-worker"
      }
    });
  }

  function createBossClient() {
    return window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: "onesabas-boss-auth"
      }
    });
  }

  function resolveBossEmail(inputNameOrEmail) {
    const clean = String(inputNameOrEmail || "").trim().toLowerCase();
    if (!clean) return "";
    if (clean.includes("@")) return clean;
    if (["ess", "esspary", "ms.esspary", "ms esspary"].includes(clean)) {
      return `ess@${cfg.BOSS_EMAIL_DOMAIN}`;
    }
    return `${clean}@${cfg.BOSS_EMAIL_DOMAIN}`;
  }

  function isBossUser(user) {
    return Boolean(user && user.app_metadata && user.app_metadata.role === "boss");
  }

  function formatDateTime(isoString) {
    if (!isoString) return "—";
    try {
      const dt = new Date(isoString);
      return new Intl.DateTimeFormat("en-MY", {
        timeZone: cfg.TIMEZONE,
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
      }).format(dt);
    } catch (_) {
      return new Date(isoString).toLocaleString();
    }
  }

  function formatDateYMD(isoString) {
    if (!isoString) return "";
    try {
      const dt = new Date(isoString);
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: cfg.TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }).formatToParts(dt);
      const y = parts.find((p) => p.type === "year")?.value || "";
      const m = parts.find((p) => p.type === "month")?.value || "";
      const d = parts.find((p) => p.type === "day")?.value || "";
      return `${y}-${m}-${d}`;
    } catch (_) {
      return isoString.slice(0, 10);
    }
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function buildWhatsAppUrl(record, approvePageUrl) {
    const typeLabel = record.attendance_type === "CLOCK_OUT" ? "Clock Out" : "Clock In";
    const empLine = record.employee_id
      ? `${record.employee_name} (${record.employee_id})`
      : record.employee_name;
    const mapsLink = `https://maps.google.com/?q=${record.latitude.toFixed(6)},${record.longitude.toFixed(6)}`;
    const lines = [
      "*ONE SABAS ATTENDANCE*",
      "Hi Ms.Esspary,",
      `Employee: ${empLine}`,
      `Type: ${typeLabel}`,
      `Time: ${formatDateTime(record.created_at || new Date().toISOString())} (MYT)`,
      `Address: ${record.address}`,
      `GPS: ${record.latitude.toFixed(6)}, ${record.longitude.toFixed(6)}`,
      `Map: ${mapsLink}`,
      record.notes ? `Notes: ${record.notes}` : null,
      `Status: PENDING`,
      `Approve / Reject: ${approvePageUrl}`
    ].filter(Boolean);

    return `https://wa.me/${cfg.BOSS_WHATSAPP}?text=${encodeURIComponent(lines.join("\n"))}`;
  }

  async function attachSignedSelfieUrls(bossClient, records, expiresInSeconds = 3600) {
    if (!Array.isArray(records) || records.length === 0) return records;
    const paths = [...new Set(records.map((r) => r.selfie_path).filter(Boolean))];
    if (paths.length === 0) return records;

    const { data, error } = await bossClient.storage
      .from("selfies")
      .createSignedUrls(paths, expiresInSeconds);

    if (error || !Array.isArray(data)) {
      return records;
    }

    const urlByPath = new Map();
    for (const item of data) {
      if (item && item.path && item.signedUrl) {
        urlByPath.set(item.path, item.signedUrl);
      }
    }

    return records.map((r) => ({
      ...r,
      signed_selfie_url: urlByPath.get(r.selfie_path) || ""
    }));
  }

  return {
    cfg,
    createAnonClient,
    createBossClient,
    resolveBossEmail,
    isBossUser,
    formatDateTime,
    formatDateYMD,
    escapeHtml,
    buildWhatsAppUrl,
    attachSignedSelfieUrls
  };
})();
