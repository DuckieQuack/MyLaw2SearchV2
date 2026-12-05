(function () {
  const SHEET_CSV_URL = "https://google.com";
  const DONATE_URL = "https://buy.stripe.com/3cI00l1tx1FF3w07Pr7wA03";

  const defaultNationalAds = [
    {
      headline: "Reach Legal Researchers on MyLaw2Search — Local, State & Federal Spots",
      subtitle: "Self-serve 728×90 placements targeted by ZIP code, State, or Federal jurisdiction.",
      url: "advertise.html"
    }
  ];

  function parseCSV(text) {
    const rows = [];
    const lines = text.trim().split(/\r?\n/);
    for (let i = 1; i < lines.length; i++) {
      const cols = [];
      let cur = "", inQuotes = false;
      for (let ch of lines[i]) {
        if (ch === '"') { inQuotes = !inQuotes; }
        else if (ch === ',' && !inQuotes) { cols.push(cur.trim()); cur = ""; }
        else { cur += ch; }
      }
      cols.push(cur.trim());
      if (cols.length >= 6) {
        rows.push({
          status: (cols[0] || "").toUpperCase(),
          level: (cols[1] || "").toUpperCase(),
          target: (cols[2] || "").toUpperCase(),
          headline: cols[3] || "",
          subtitle: cols[4] || "Sponsored Legal Resource",
          url: cols[5] || "advertise.html"
        });
      }
    }
    return rows.filter(r => r.status === "ACTIVE" && r.headline.length > 0);
  }

  async function detectVisitorLocation() {
    try {
      const res = await fetch("https://ipapi.co");
      if (!res.ok) return { zip: "", state: "" };
      const data = await res.json();
      return {
        zip: (data.postal || "").trim(),
        state: (data.region_code || "").trim().toUpperCase()
      };
    } catch {
      return { zip: "", state: "" };
    }
  }

  async function mountAndRenderFooterAd() {
    document.querySelectorAll("#ad-footer-wrapper").forEach(el => el.remove());

    const wrapper = document.createElement("div");
    wrapper.id = "ad-footer-wrapper";
    wrapper.style.cssText = "width: 100%; background: #f8f9fa; border-top: 1px solid #e0e0e0; padding: 14px 10px; text-align: center; margin-top: 40px; box-sizing: border-box;";
    wrapper.innerHTML = `
      <div style="font-size: 10px; color: #888; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px;">
        Sponsored Legal Resources
      </div>
      <div id="dynamic-footer-banner" style="max-width: 728px; height: 90px; margin: 0 auto; overflow: hidden; border-radius: 6px; box-shadow: 0 2px 6px rgba(0,0,0,0.08);"></div>
      <div style="margin-top: 8px; font-size: 11px; color: #666;">
        <a href="advertise.html" style="color: #555; text-decoration: underline;">Advertise your law firm or local legal service here</a>
        &nbsp;•&nbsp;
        <a href="${DONATE_URL}" target="_blank" rel="noopener noreferrer" style="color: #2b6cb0; font-weight: 600; text-decoration: underline;">☕ Support MyLaw2Search</a>
      </div>
    `;
    const f = document.querySelector('.site-footer');
f ? f.parentNode.insertBefore(wrapper, f) : document.body.appendChild(wrapper);


    const container = document.getElementById("dynamic-footer-banner");

    let activeAds = [];
    try {
      const csvRes = await fetch(SHEET_CSV_URL + "&t=" + Date.now());
      const csvText = await csvRes.text();
      activeAds = parseCSV(csvText);
    } catch (e) {
      console.warn("Using default ad fallback:", e);
    }

    const geo = await detectVisitorLocation();

    const zipMatches = activeAds.filter(a => a.level === "ZIP" && a.target === geo.zip);
    const stateMatches = activeAds.filter(a => a.level === "STATE" && a.target === geo.state);
    const federalMatches = activeAds.filter(a => a.level === "FEDERAL" || a.level === "NATIONAL");

    const pool = zipMatches.length ? zipMatches
               : stateMatches.length ? stateMatches
               : federalMatches.length ? federalMatches
               : defaultNationalAds;

    const chosen = pool[Math.floor(Math.random() * pool.length)];

    container.innerHTML = `
      <a href="${chosen.url}" target="_blank" rel="noopener noreferrer" style="display: flex; align-items: center; justify-content: space-between; width: 100%; height: 100%; padding: 0 24px; box-sizing: border-box; background: linear-gradient(90deg, #1a365d 0%, #2b6cb0 100%); color: #ffffff; text-decoration: none; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
        <div style="text-align: left; max-width: 75%;">
          <div style="font-size: 15px; font-weight: 700; line-height: 1.25;">${chosen.headline}</div>
          <div style="font-size: 12px; opacity: 0.9; margin-top: 4px;">${chosen.subtitle}</div>
        </div>
        <div style="background: #f6ad55; color: #1a202c; font-weight: 700; font-size: 13px; padding: 8px 16px; border-radius: 4px; white-space: nowrap;">Learn More →</div>
      </a>
    `;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountAndRenderFooterAd);
  } else {
    mountAndRenderFooterAd();
  }
})();
