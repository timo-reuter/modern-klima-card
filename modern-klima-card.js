/**
 * Modern Klima Card for Home Assistant (v1.0)
 * Design-System passend zu modern-temp-card, modern-mehrfach-dimm-schalter,
 * modern-mehrfach-schalter, modern-rollo-schalter, modern-zeitplan und modern-shelly-3em:
 * - Temperatur-Hero mit dynamischer Farbe (Kühl = Blau, Angenehm = Orange, Warm = Rot)
 * - Temperatur-Skalenbalken (10 °C bis 35 °C) mit Positionsmarker
 * - 2 Detail-Kacheln für Luftfeuchtigkeit (%) und Akkustand (%) mit Fortschrittsbalken & Status
 * - Batterie-Badge im Header mit niedrigem Ladezustand-Hinweis
 * - Dark- & Light-Mode über HA-Theme-Variablen, Ambient-Glow, keine externen Abhängigkeiten
 * - Visueller UI-Editor (getConfigElement) & getStubConfig
 */

class ModernKlimaCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = {};
    this._hass = null;
    this._structKey = '';
    this._uid = 'mkc-' + Math.random().toString(36).slice(2, 9);
  }

  static getStubConfig(hass) {
    let tempEntity = '';
    let humEntity = '';
    let batEntity = '';

    if (hass && hass.states) {
      const ids = Object.keys(hass.states);
      tempEntity = ids.find((id) => id.startsWith('sensor.') && hass.states[id].attributes?.device_class === 'temperature') || '';
      humEntity = ids.find((id) => id.startsWith('sensor.') && hass.states[id].attributes?.device_class === 'humidity') || '';
      batEntity = ids.find((id) => id.startsWith('sensor.') && hass.states[id].attributes?.device_class === 'battery') || '';
    }

    return {
      title: 'Klima',
      subtitle: 'Temperatur und Luftfeuchte',
      temperature_entity: tempEntity || 'sensor.klima_temperatur',
      humidity_entity: humEntity || 'sensor.klima_luftfeuchtigkeit',
      battery_entity: batEntity || 'sensor.klima_batterie',
      temp_min: 10,
      temp_max: 35,
      cold_threshold: 18,
      warm_threshold: 24,
      battery_low_threshold: 20,
      accent_color: '#f97316'
    };
  }

  static getConfigElement() {
    return document.createElement('modern-klima-card-editor');
  }

  setConfig(config) {
    if (!config) {
      throw new Error('Ungültige Kartenkonfiguration.');
    }

    const numOr = (val, fallback) => {
      const n = Number(val);
      return Number.isFinite(n) ? n : fallback;
    };

    this._config = {
      title: config.title !== undefined ? String(config.title) : 'Klima',
      subtitle: config.subtitle !== undefined ? String(config.subtitle) : 'Temperatur und Luftfeuchte',
      temperature_entity: config.temperature_entity ? String(config.temperature_entity).trim() : '',
      humidity_entity: config.humidity_entity ? String(config.humidity_entity).trim() : '',
      battery_entity: config.battery_entity ? String(config.battery_entity).trim() : '',
      temp_min: numOr(config.temp_min, 10),
      temp_max: numOr(config.temp_max, 35),
      cold_threshold: numOr(config.cold_threshold, 18),
      warm_threshold: numOr(config.warm_threshold, 24),
      battery_low_threshold: numOr(config.battery_low_threshold, 20),
      accent_color: config.accent_color || '#f97316'
    };

    if (this._config.temp_max <= this._config.temp_min) {
      this._config.temp_min = 10;
      this._config.temp_max = 35;
    }

    const nextKey = JSON.stringify({
      hasHum: Boolean(this._config.humidity_entity),
      hasBat: Boolean(this._config.battery_entity)
    });

    if (nextKey !== this._structKey) {
      this._structKey = nextKey;
      this._renderSkeleton();
    }

    this._updateState();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._structKey) return;
    this._updateState();
  }

  getCardSize() {
    return 4;
  }

  getGridOptions() {
    return {
      columns: 'full',
      min_columns: 6
    };
  }

  _esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  _num(entityId) {
    if (!entityId || !this._hass?.states?.[entityId]) return null;
    const raw = this._hass.states[entityId].state;
    if (raw === 'unavailable' || raw === 'unknown' || raw === '' || raw === null) return null;
    const parsed = parseFloat(String(raw).replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : null;
  }

  _fmt(val, decimals = 1) {
    if (val === null || !Number.isFinite(val)) return '–';
    return val.toLocaleString('de-DE', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  _tempMeta(temp) {
    if (temp === null) {
      return { color: '#9ca3af', soft: 'rgba(156,163,175,0.14)', border: 'rgba(156,163,175,0.35)', label: 'Keine Daten' };
    }
    if (temp < this._config.cold_threshold) {
      return { color: '#3b82f6', soft: 'rgba(59,130,246,0.14)', border: 'rgba(59,130,246,0.40)', label: 'Kühl' };
    }
    if (temp >= this._config.warm_threshold) {
      return { color: '#ef4444', soft: 'rgba(239,68,68,0.14)', border: 'rgba(239,68,68,0.40)', label: 'Warm' };
    }
    return {
      color: this._config.accent_color || '#f97316',
      soft: 'rgba(249,115,22,0.14)',
      border: 'rgba(249,115,22,0.40)',
      label: 'Angenehm'
    };
  }

  _humidityMeta(hum) {
    if (hum === null) return { color: '#9ca3af', label: 'Keine Daten' };
    if (hum < 35) return { color: '#f59e0b', label: 'Trocken' };
    if (hum <= 60) return { color: '#0ea5e9', label: 'Optimal' };
    return { color: '#3b82f6', label: 'Feucht' };
  }

  _batteryMeta(bat) {
    if (bat === null) return { color: '#9ca3af', soft: 'rgba(156,163,175,0.12)', border: 'rgba(156,163,175,0.3)', label: '–', low: false };
    if (bat <= this._config.battery_low_threshold) {
      return { color: '#ef4444', soft: 'rgba(239,68,68,0.14)', border: 'rgba(239,68,68,0.42)', label: 'Batterie wechseln', low: true };
    }
    if (bat <= 45) {
      return { color: '#f59e0b', soft: 'rgba(245,158,11,0.14)', border: 'rgba(245,158,11,0.38)', label: 'Mittel', low: false };
    }
    return { color: '#10b981', soft: 'rgba(16,185,129,0.14)', border: 'rgba(16,185,129,0.38)', label: 'Gut', low: false };
  }

  _renderSkeleton() {
    const u = this._uid;
    const hasTiles = Boolean(this._config.humidity_entity || this._config.battery_entity);

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          --mkc-bg: var(--ha-card-background, var(--card-background-color, #18191c));
          --mkc-surface: var(--secondary-background-color, rgba(255, 255, 255, 0.04));
          --mkc-border: var(--divider-color, rgba(255, 255, 255, 0.09));
          --mkc-text: var(--primary-text-color, #f3f4f6);
          --mkc-muted: var(--secondary-text-color, #9ca3af);
          --mkc-radius: var(--ha-card-border-radius, 20px);
          --mkc-accent: #f97316;
          --mkc-accent-soft: rgba(249, 115, 22, 0.14);
          --mkc-accent-border: rgba(249, 115, 22, 0.42);
        }

        ha-card {
          position: relative;
          background: var(--mkc-bg);
          color: var(--mkc-text);
          border-radius: var(--mkc-radius);
          border: 1px solid var(--mkc-border);
          padding: 18px 20px 18px 20px;
          box-sizing: border-box;
          font-family: var(--paper-font-body1_-_font-family, system-ui, -apple-system, sans-serif);
          overflow: hidden;
        }

        .ambient-glow {
          position: absolute;
          top: -72px;
          left: -40px;
          width: 280px;
          height: 190px;
          border-radius: 50%;
          background: var(--mkc-accent);
          opacity: 0.14;
          filter: blur(58px);
          pointer-events: none;
          transition: background-color 0.35s ease;
        }

        .inner {
          position: relative;
          z-index: 2;
        }

        .header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .identity {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
        }

        .icon-badge {
          width: 40px;
          height: 40px;
          border-radius: 12px;
          background: var(--mkc-accent-soft);
          border: 1px solid var(--mkc-accent-border);
          color: var(--mkc-accent);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: all 0.25s ease;
        }

        .title-stack {
          min-width: 0;
        }

        .title {
          font-size: 1.04rem;
          font-weight: 700;
          letter-spacing: -0.01em;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .subtitle {
          font-size: 0.76rem;
          color: var(--mkc-muted);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          margin-top: 1px;
        }

        .bat-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 10px;
          border-radius: 999px;
          border: 1px solid var(--mkc-border);
          background: var(--mkc-surface);
          font-size: 0.74rem;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
          flex-shrink: 0;
        }

        .hero {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 12px;
          margin-top: 16px;
        }

        .temp-val {
          font-size: clamp(2.5rem, 6vw, 3.3rem);
          font-weight: 800;
          line-height: 1;
          letter-spacing: -0.03em;
          font-variant-numeric: tabular-nums;
          transition: color 0.25s ease;
        }

        .temp-unit {
          font-size: 0.48em;
          font-weight: 600;
          margin-left: 3px;
          opacity: 0.8;
        }

        .temp-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 12px;
          border-radius: 999px;
          font-size: 0.76rem;
          font-weight: 600;
          border: 1px solid var(--mkc-accent-border);
          background: var(--mkc-accent-soft);
          color: var(--mkc-accent);
          margin-bottom: 4px;
        }

        .dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: currentColor;
        }

        /* Temperatur-Skalenbalken */
        .scale-wrap {
          margin-top: 14px;
        }

        .scale-track {
          position: relative;
          height: 8px;
          border-radius: 999px;
          background: linear-gradient(90deg, #3b82f6 0%, #10b981 36%, #f97316 68%, #ef4444 100%);
          opacity: 0.88;
        }

        .scale-thumb {
          position: absolute;
          top: 50%;
          left: 50%;
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: #ffffff;
          border: 3px solid var(--mkc-accent);
          transform: translate(-50%, -50%);
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
          transition: left 0.35s ease, border-color 0.25s ease;
        }

        .scale-labels {
          display: flex;
          justify-content: space-between;
          font-size: 0.68rem;
          color: var(--mkc-muted);
          margin-top: 5px;
          font-variant-numeric: tabular-nums;
        }

        /* Kacheln Luftfeuchtigkeit & Akku */
        .tiles {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
          margin-top: 16px;
        }

        .tiles.single {
          grid-template-columns: 1fr;
        }

        .tile {
          background: var(--mkc-surface);
          border: 1px solid var(--mkc-border);
          border-radius: 14px;
          padding: 12px 13px;
          display: flex;
          flex-direction: column;
          gap: 7px;
        }

        .tile-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          font-size: 0.74rem;
          color: var(--mkc-muted);
          font-weight: 500;
        }

        .tile-head-left {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }

        .tile-val {
          font-size: 1.25rem;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
          line-height: 1.1;
        }

        .bar-bg {
          width: 100%;
          height: 5px;
          border-radius: 999px;
          background: rgba(127, 127, 127, 0.20);
          overflow: hidden;
        }

        .bar-fill {
          height: 100%;
          width: 0%;
          border-radius: 999px;
          transition: width 0.35s ease, background-color 0.25s ease;
        }

        .tile-status {
          font-size: 0.7rem;
          color: var(--mkc-muted);
          font-weight: 500;
        }
      </style>

      <ha-card>
        <div class="ambient-glow" id="${u}-glow"></div>
        <div class="inner">
          <div class="header">
            <div class="identity">
              <div class="icon-badge" id="${u}-icon-badge">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"></path>
                </svg>
              </div>
              <div class="title-stack">
                <div class="title" id="${u}-title">${this._esc(this._config.title)}</div>
                <div class="subtitle" id="${u}-subtitle">${this._esc(this._config.subtitle)}</div>
              </div>
            </div>

            ${this._config.battery_entity ? `
              <div class="bat-pill" id="${u}-bat-pill">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="2" y="7" width="16" height="10" rx="2" ry="2"></rect>
                  <line x1="22" y1="11" x2="22" y2="13"></line>
                </svg>
                <span id="${u}-bat-pill-txt">– %</span>
              </div>
            ` : ''}
          </div>

          <div class="hero">
            <div class="temp-val" id="${u}-temp-val">–<span class="temp-unit">°C</span></div>
            <div class="temp-pill" id="${u}-temp-pill">
              <span class="dot"></span>
              <span id="${u}-temp-label">–</span>
            </div>
          </div>

          <div class="scale-wrap">
            <div class="scale-track">
              <div class="scale-thumb" id="${u}-scale-thumb"></div>
            </div>
            <div class="scale-labels">
              <span id="${u}-lbl-min">${this._config.temp_min} °C</span>
              <span>${Math.round((this._config.temp_min + this._config.temp_max) / 2)} °C</span>
              <span id="${u}-lbl-max">${this._config.temp_max} °C</span>
            </div>
          </div>

          ${hasTiles ? `
            <div class="tiles ${(this._config.humidity_entity && this._config.battery_entity) ? '' : 'single'}">
              ${this._config.humidity_entity ? `
                <div class="tile">
                  <div class="tile-head">
                    <span class="tile-head-left">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" id="${u}-hum-ico">
                        <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>
                      </svg>
                      Luftfeuchte
                    </span>
                  </div>
                  <div class="tile-val" id="${u}-hum-val">– %</div>
                  <div class="bar-bg"><div class="bar-fill" id="${u}-hum-bar"></div></div>
                  <div class="tile-status" id="${u}-hum-status">–</div>
                </div>
              ` : ''}

              ${this._config.battery_entity ? `
                <div class="tile">
                  <div class="tile-head">
                    <span class="tile-head-left">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" id="${u}-bat-ico">
                        <rect x="2" y="7" width="16" height="10" rx="2" ry="2"></rect>
                        <line x1="22" y1="11" x2="22" y2="13"></line>
                      </svg>
                      Akkustand
                    </span>
                  </div>
                  <div class="tile-val" id="${u}-bat-val">– %</div>
                  <div class="bar-bg"><div class="bar-fill" id="${u}-bat-bar"></div></div>
                  <div class="tile-status" id="${u}-bat-status">–</div>
                </div>
              ` : ''}
            </div>
          ` : ''}
        </div>
      </ha-card>
    `;
  }

  _updateState() {
    const u = this._uid;
    const titleEl = this.shadowRoot.getElementById(`${u}-title`);
    const subEl = this.shadowRoot.getElementById(`${u}-subtitle`);
    if (titleEl) titleEl.textContent = this._config.title;
    if (subEl) subEl.textContent = this._config.subtitle;

    // Temperatur
    const temp = this._num(this._config.temperature_entity);
    const tMeta = this._tempMeta(temp);

    this.style.setProperty('--mkc-accent', tMeta.color);
    this.style.setProperty('--mkc-accent-soft', tMeta.soft);
    this.style.setProperty('--mkc-accent-border', tMeta.border);

    const tempValEl = this.shadowRoot.getElementById(`${u}-temp-val`);
    const tempLblEl = this.shadowRoot.getElementById(`${u}-temp-label`);
    const thumbEl = this.shadowRoot.getElementById(`${u}-scale-thumb`);
    const minLbl = this.shadowRoot.getElementById(`${u}-lbl-min`);
    const maxLbl = this.shadowRoot.getElementById(`${u}-lbl-max`);

    if (tempValEl) {
      tempValEl.innerHTML = `${this._fmt(temp, 1)}<span class="temp-unit">°C</span>`;
      tempValEl.style.color = tMeta.color;
    }
    if (tempLblEl) tempLblEl.textContent = tMeta.label;
    if (minLbl) minLbl.textContent = `${this._config.temp_min} °C`;
    if (maxLbl) maxLbl.textContent = `${this._config.temp_max} °C`;

    if (thumbEl) {
      const span = this._config.temp_max - this._config.temp_min;
      const pct = temp === null
        ? 50
        : Math.max(0, Math.min(100, ((temp - this._config.temp_min) / span) * 100));
      thumbEl.style.left = `${pct.toFixed(1)}%`;
      thumbEl.style.borderColor = tMeta.color;
    }

    // Luftfeuchtigkeit
    if (this._config.humidity_entity) {
      const hum = this._num(this._config.humidity_entity);
      const hMeta = this._humidityMeta(hum);
      const humVal = this.shadowRoot.getElementById(`${u}-hum-val`);
      const humBar = this.shadowRoot.getElementById(`${u}-hum-bar`);
      const humStatus = this.shadowRoot.getElementById(`${u}-hum-status`);
      const humIco = this.shadowRoot.getElementById(`${u}-hum-ico`);

      if (humVal) humVal.textContent = hum === null ? '– %' : `${this._fmt(hum, 1)} %`;
      if (humBar) {
        humBar.style.width = hum === null ? '0%' : `${Math.max(0, Math.min(100, hum))}%`;
        humBar.style.background = hMeta.color;
      }
      if (humStatus) humStatus.textContent = hMeta.label;
      if (humIco) humIco.style.color = hMeta.color;
    }

    // Akkustand
    if (this._config.battery_entity) {
      const bat = this._num(this._config.battery_entity);
      const bMeta = this._batteryMeta(bat);
      const batVal = this.shadowRoot.getElementById(`${u}-bat-val`);
      const batBar = this.shadowRoot.getElementById(`${u}-bat-bar`);
      const batStatus = this.shadowRoot.getElementById(`${u}-bat-status`);
      const batIco = this.shadowRoot.getElementById(`${u}-bat-ico`);
      const batPill = this.shadowRoot.getElementById(`${u}-bat-pill`);
      const batPillTxt = this.shadowRoot.getElementById(`${u}-bat-pill-txt`);

      const txt = bat === null ? '– %' : `${this._fmt(bat, 0)} %`;
      if (batVal) batVal.textContent = bat === null ? '– %' : `${this._fmt(bat, 1)} %`;
      if (batBar) {
        batBar.style.width = bat === null ? '0%' : `${Math.max(0, Math.min(100, bat))}%`;
        batBar.style.background = bMeta.color;
      }
      if (batStatus) {
        batStatus.textContent = bMeta.label;
        batStatus.style.color = bMeta.low ? bMeta.color : 'var(--mkc-muted)';
      }
      if (batIco) batIco.style.color = bMeta.color;
      if (batPill) {
        batPill.style.color = bMeta.color;
        batPill.style.background = bMeta.soft;
        batPill.style.borderColor = bMeta.border;
      }
      if (batPillTxt) batPillTxt.textContent = txt;
    }
  }
}

class ModernKlimaCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = {};
    this._hass = null;
  }

  setConfig(config) {
    this._config = {
      title: 'Klima',
      subtitle: 'Temperatur und Luftfeuchte',
      temperature_entity: '',
      humidity_entity: '',
      battery_entity: '',
      temp_min: 10,
      temp_max: 35,
      cold_threshold: 18,
      warm_threshold: 24,
      battery_low_threshold: 20,
      accent_color: '#f97316',
      ...config
    };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._populateDatalist();
  }

  _populateDatalist() {
    if (!this._hass?.states) return;
    const dl = this.shadowRoot?.getElementById('mkc-sensor-list');
    if (dl && dl.children.length === 0) {
      const sensors = Object.keys(this._hass.states).filter((id) => id.startsWith('sensor.'));
      dl.innerHTML = sensors
        .map((id) => `<option value="${id}">${this._hass.states[id].attributes?.friendly_name || id}</option>`)
        .join('');
    }
  }

  _emitChange() {
    this.dispatchEvent(
      new CustomEvent('config-changed', {
        detail: { config: this._config },
        bubbles: true,
        composed: true
      })
    );
  }

  _esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  _render() {
    this.shadowRoot.innerHTML = `
      <style>
        .editor { display: flex; flex-direction: column; gap: 11px; padding: 8px 0; font-family: inherit; }
        .row { display: flex; flex-direction: column; gap: 4px; }
        .row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .row-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; }
        label { font-size: 0.82rem; font-weight: 600; color: var(--primary-text-color); }
        input[type="text"], input[type="number"] {
          padding: 7px 9px; border-radius: 8px; border: 1px solid var(--divider-color, #444);
          background: var(--card-background-color, #1c1c1e); color: var(--primary-text-color, #fff);
          font-size: 0.86rem; width: 100%; box-sizing: border-box;
        }
      </style>

      <datalist id="mkc-sensor-list"></datalist>

      <div class="editor">
        <div class="row-2">
          <div class="row">
            <label>Titel</label>
            <input type="text" id="ed-title" value="${this._esc(this._config.title)}" />
          </div>
          <div class="row">
            <label>Untertitel</label>
            <input type="text" id="ed-sub" value="${this._esc(this._config.subtitle)}" />
          </div>
        </div>

        <div class="row">
          <label>Temperatur-Sensor</label>
          <input type="text" id="ed-temp" list="mkc-sensor-list" value="${this._esc(this._config.temperature_entity)}" placeholder="sensor.klima_temperatur" />
        </div>

        <div class="row-2">
          <div class="row">
            <label>Luftfeuchte-Sensor</label>
            <input type="text" id="ed-hum" list="mkc-sensor-list" value="${this._esc(this._config.humidity_entity)}" placeholder="sensor.klima_luftfeuchtigkeit" />
          </div>
          <div class="row">
            <label>Akku-Sensor</label>
            <input type="text" id="ed-bat" list="mkc-sensor-list" value="${this._esc(this._config.battery_entity)}" placeholder="sensor.klima_batterie" />
          </div>
        </div>

        <div class="row-2">
          <div class="row">
            <label>Skala Min (°C)</label>
            <input type="number" step="1" id="ed-min" value="${this._config.temp_min}" />
          </div>
          <div class="row">
            <label>Skala Max (°C)</label>
            <input type="number" step="1" id="ed-max" value="${this._config.temp_max}" />
          </div>
        </div>

        <div class="row-3">
          <div class="row">
            <label>Kühl bis (°C)</label>
            <input type="number" step="0.5" id="ed-cold" value="${this._config.cold_threshold}" />
          </div>
          <div class="row">
            <label>Warm ab (°C)</label>
            <input type="number" step="0.5" id="ed-warm" value="${this._config.warm_threshold}" />
          </div>
          <div class="row">
            <label>Akku-Warnung (%)</label>
            <input type="number" step="1" id="ed-bat-low" value="${this._config.battery_low_threshold}" />
          </div>
        </div>
      </div>
    `;

    this._populateDatalist();

    const bind = (id, key, isNum = false) => {
      const el = this.shadowRoot.getElementById(id);
      if (!el) return;
      el.addEventListener(isNum ? 'change' : 'input', (e) => {
        const val = isNum ? Number(e.target.value) : e.target.value.trim();
        this._config = { ...this._config, [key]: isNum && !Number.isFinite(val) ? this._config[key] : val };
        this._emitChange();
      });
    };

    bind('ed-title', 'title');
    bind('ed-sub', 'subtitle');
    bind('ed-temp', 'temperature_entity');
    bind('ed-hum', 'humidity_entity');
    bind('ed-bat', 'battery_entity');
    bind('ed-min', 'temp_min', true);
    bind('ed-max', 'temp_max', true);
    bind('ed-cold', 'cold_threshold', true);
    bind('ed-warm', 'warm_threshold', true);
    bind('ed-bat-low', 'battery_low_threshold', true);
  }
}

if (!customElements.get('modern-klima-card')) {
  customElements.define('modern-klima-card', ModernKlimaCard);
}
if (!customElements.get('modern-klima-card-editor')) {
  customElements.define('modern-klima-card-editor', ModernKlimaCardEditor);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === 'modern-klima-card')) {
  window.customCards.push({
    type: 'modern-klima-card',
    name: 'Modern Klima Card',
    description: 'Moderne Klima-Karte für Temperatur, Luftfeuchtigkeit und Akkustand mit dynamischer Farbgebung.',
    preview: true
  });
}
