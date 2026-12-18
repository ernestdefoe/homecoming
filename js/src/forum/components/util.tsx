import app from 'flarum/forum/app';
import Icon from 'flarum/common/components/Icon';
import type Mithril from 'mithril';
import type User from 'flarum/common/models/User';
import type Group from 'flarum/common/models/Group';
import type { Progress, Stat } from '../store';

export const EXT = 'ernestdefoe-homecoming';

export const t = (key: string, params: Record<string, unknown> = {}) => app.translator.trans(`${EXT}.forum.${key}`, params);
export const tText = (key: string, params: Record<string, unknown> = {}) => String(app.translator.trans(`${EXT}.forum.${key}`, params, true));

/** By the member's own clock. */
export function greeting(): string {
  const h = new Date().getHours();
  return tText(`greeting.${h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 17 ? 'afternoon' : 'evening'}`);
}

export function firstName(user: User): string {
  return String(user.displayName() || user.username() || '').split(/\s+/)[0];
}

const format = (n: number) => new Intl.NumberFormat(app.translator.getLocale?.() || undefined).format(n);

export const count = (n: number, cap = 100) => (n >= cap ? `${cap - 1}+` : format(n));

/** Renown's rank name: the admin's, else the language pack's. */
function renownRankName(rank: number): string {
  const custom = app.forum.attribute<any>('renown')?.ranks?.[rank - 1]?.name;
  return custom || String(app.translator.trans(`ernestdefoe-renown.lib.ranks.${rank}`, {}, true));
}

/** The member's most visible group: the first one that isn't "Member" or hidden. */
function topGroup(user: User): Group | null {
  const groups = (user.groups() || []) as Group[];
  return groups.find((g) => g && g.id() !== '3' && !(g as any).isHidden?.()) || null;
}

export interface Pill {
  name: string;
  color: string | null;
  icon: string | null;
}

/** A rank from the points extension, else the top group, else nothing. */
export function pill(user: User, progress: Progress | null): Pill | null {
  if (progress?.source === 'renown' && progress.rank) return { name: renownRankName(progress.rank), color: null, icon: 'fas fa-star' };
  if (progress?.name) return { name: progress.name, color: progress.color || null, icon: 'fas fa-star' };
  const group = topGroup(user);
  return group ? { name: group.nameSingular(), color: group.color() || null, icon: group.icon() || null } : null;
}

export interface Climb {
  pct: number;
  remaining: number;
  next: string | null;
}

export function climb(p: Progress | null): Climb | null {
  if (!p) return null;
  const next = p.source === 'renown' ? (p.nextRank ? renownRankName(p.nextRank) : null) : p.nextName || null;
  if (p.max === null || p.max === undefined || !next) return { pct: 100, remaining: 0, next: null };
  const span = Math.max(1, p.max - p.min);
  return {
    pct: Math.max(0, Math.min(100, Math.round(((p.points - p.min) / span) * 100))),
    remaining: Math.max(0, p.max - p.points),
    next,
  };
}

export function statLabel(stat: Stat) {
  return t(`stats.${stat.key}`);
}

export function statValue(stat: Stat): string {
  if (stat.value === null || stat.value === undefined) return '–';
  if (stat.key === 'joined') return dayjs(String(stat.value)).format('MMM YYYY');
  return format(Number(stat.value));
}

/** WMO weather codes, as Open-Meteo sends them. */
export function condition(code: number): string {
  if (code === 0) return 'clear';
  if (code === 1) return 'mostly_clear';
  if (code === 2) return 'partly_cloudy';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if (code === 66 || code === 67) return 'freezing_rain';
  if (code >= 61 && code <= 65) return 'rain';
  if (code >= 71 && code <= 77) return 'snow';
  if (code >= 80 && code <= 82) return 'showers';
  if (code === 85 || code === 86) return 'snow_showers';
  if (code >= 95) return 'thunderstorm';
  return 'cloudy';
}

export function weatherIcon(code: number, day: boolean): string {
  const c = condition(code);
  if (c === 'clear' || c === 'mostly_clear') return day ? 'fas fa-sun' : 'fas fa-moon';
  if (c === 'partly_cloudy') return day ? 'fas fa-cloud-sun' : 'fas fa-cloud-moon';
  if (c === 'fog') return 'fas fa-smog';
  if (c === 'drizzle' || c === 'rain' || c === 'freezing_rain') return 'fas fa-cloud-rain';
  if (c === 'showers') return 'fas fa-cloud-showers-heavy';
  if (c === 'snow' || c === 'snow_showers') return 'fas fa-snowflake';
  if (c === 'thunderstorm') return 'fas fa-cloud-bolt';
  return 'fas fa-cloud';
}

export function unit(): 'c' | 'f' {
  const own = app.session.user?.preferences()?.homecomingUnit;
  if (own === 'c' || own === 'f') return own;
  return app.forum.attribute('homecomingUnit') === 'f' ? 'f' : 'c';
}

/** °C in, the member's unit out. */
export function degrees(c: number | null, withUnit = true): string {
  if (c === null || c === undefined) return '';
  const u = unit();
  const n = Math.round(u === 'f' ? (c * 9) / 5 + 32 : c);
  return withUnit ? `${n}°${u === 'f' ? 'F' : 'C'}` : `${n}°`;
}

export const links = {
  unread: () => app.route('index', { q: 'is:unread' }),
  notifications: () => app.route('notifications'),
  newPosts: () => app.route('index', { sort: 'latest' }),
};

export const canStart = () => !!app.forum.attribute('canStartDiscussion');

export function startDiscussion(): void {
  if (!app.session.user) return;
  app.composer
    .load(() => (flarum as any).reg.asyncModuleImport('flarum/forum/components/DiscussionComposer'), { user: app.session.user })
    .then(() => app.composer.show());
}

/*
 * ONE start-discussion control per page (MissGamerz, 2026-12-18). Core's sidebar button
 * (the header pencil on phones), Bespoke's header-nav copy and Cascade's feed box all
 * open the same composer, so ours stands down while any of them is visible; with none,
 * only the first Homecoming piece on the page keeps its button. Decided after the draw,
 * from what is really shown (a theme that hides core's button with CSS hands the job
 * back to us), and before the browser paints: Mithril runs these hooks at the end of
 * the render, so the duplicate never flashes. Mithril never touches `hidden` here.
 */
const OTHER_START = '.IndexPage-newDiscussion, .Cascade-composer-trigger';

const shown = (e: Element) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';

export function syncStartButtons(): void {
  const ours = document.querySelectorAll<HTMLElement>('.Homecoming-start');
  if (!ours.length) return;
  let taken = [...document.querySelectorAll(OTHER_START)].some((e) => !e.closest('.Homecoming') && shown(e));
  ours.forEach((b) => {
    b.hidden = taken;
    if (!taken) taken = shown(b);
  });
}

export function StartButton(withIcon: boolean): Mithril.Children {
  if (!canStart()) return null;
  return (
    <button
      type="button"
      className="Button Button--primary Homecoming-start"
      onclick={startDiscussion}
      oncreate={syncStartButtons}
      onupdate={syncStartButtons}
    >
      {withIcon ? <Icon name="fas fa-pen" className="Button-icon" /> : null}
      <span className="Button-label">{t('start_discussion')}</span>
    </button>
  );
}

export function showModal(name: 'LogInModal' | 'SignUpModal'): void {
  app.modal.show(() => (flarum as any).reg.asyncModuleImport(`flarum/forum/components/${name}`));
}

/** "Use my location" is offered: weather and the admin switch on, a browser that can ask, over https. */
export function canLocate(): boolean {
  return (
    !!app.forum.attribute('homecomingWeather') &&
    !!app.forum.attribute('homecomingGeolocate') &&
    typeof navigator !== 'undefined' &&
    'geolocation' in navigator &&
    window.isSecureContext
  );
}

export const locating = { busy: false };

/**
 * Ask the browser where the member is, only because they clicked. The point is
 * rounded to two decimals (about a kilometre) before it leaves the browser.
 * Declined, unavailable or slow: nothing changes and nothing is shown.
 */
export function useMyLocation(done: () => void): void {
  if (locating.busy || !canLocate()) return;
  locating.busy = true;
  m.redraw();
  const finish = () => {
    locating.busy = false;
    m.redraw();
  };
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const round = (n: number) => Math.round(n * 100) / 100;
      const body = { lat: round(pos.coords.latitude), lng: round(pos.coords.longitude) };
      const send = () =>
        app.request<{ retry?: boolean }>({ method: 'POST', url: app.forum.attribute('apiUrl') + '/homecoming/locate', body, errorHandler: () => {} });
      send()
        .then((res) => {
          done();
          // The forum's one town lookup this second was taken: the place is saved; ask once more for its name.
          if (res?.retry)
            setTimeout(
              () =>
                send()
                  .then(done)
                  .catch(() => {}),
              1200
            );
        })
        .catch(() => {})
        .finally(finish);
    },
    finish,
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 3600000 }
  );
}
