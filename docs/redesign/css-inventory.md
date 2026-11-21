# CSS inventory after the Apple-calm foundation pass

The foundation now lives in `src/styles/` and loads first (see `src/main.jsx`):

| File | Owns |
|---|---|
| `styles/tokens.css` | Every design token: the light default, Dark, High contrast, the named accent themes (ocean, sky, sage, lavender, rose, peach, sand, plus retired ids as aliases), `data-contrast`, `data-buttons`, `data-text` zoom, layout steps. Legacy names (`--good*`, `--warn*`, `--bad*`, `--primary-fill`, `--primary-text`, `--glass*`, `--rail-*`, `--tint-*`, `--radius`, `--r-card`, `--tap`, ...) are mapped onto the new palette. |
| `styles/base.css` | Reset, body type (system font, 18px), h1/h2/h3 scale, links, focus rings, reduced motion / Calm screen, Bold text, utilities (`.stack .muted .center .lead .divider .sr-only h2.section h3.subsection .page-intro .section-title .section-head .reveal .boot`), Google Translate chrome. |
| `styles/components.css` | `.btn*`, `.btn-row`, `.icon-btn`, `.card*`, `.pill*`, `.loading .spinner .empty* .hero-empty* .tip-card* .skeleton*`, `.field* .input*`, `.segmented*` and `.mkt-seg*` (Segmented.jsx), `.switch*`, `.chip(s)*`, `.avatar`, `.sheet* .sheet-overlay .dialog-msg`, `.alert* .alert-overlay`, `.toast* .toast-stack`, `.fold*`, `.rd-list .rd-row* .rd-group`, `.drows .drow*` (DoseRow), `.dose*` (dose chip, skip, locked, why/reasons). |
| `styles/shell.css` | `.app-shell .ambient .skip-link .offline-bar .topbar* .content .page .subbar* .who-chip* .add-menu* .bottom-nav*` (tab bar + sidebar), `.qs*` (QuickSettings), `.due-alarm*`, print chrome. |

**Rule for screen agents:** the old files below no longer define tokens or base
components. When you migrate a screen, move its rules into a new
`src/styles/screens/<screen>.css` (or similar), restyle them on the tokens, and
delete them from the old file. When an old file is empty, remove its import from
`main.jsx`. Old rules still reference legacy tokens (`--good-ink`, `--glass`,
`--primary-fill`, ...) – they resolve, but prefer the new names
(`--success`, `--surface`, `--primary`).

Several old files still contain **screen-scoped overrides of foundation classes**
(e.g. `.home-w .drow`, `.tmed .drow__take`, `.wiz .btn`, `.settings-group .card`).
They are listed under their screen; review each one – most can simply be deleted
once the screen adopts the foundation look.

Sizes are line counts after this pass (`glass.css` and `liquid.css` are deleted;
their surviving screen rules were appended to the end of `index.css` and
`marketing.css` under a "moved here from glass.css" banner).

---

## Owner: Home
`src/screens/Home.jsx`, home widgets, MedCalendar on Home, NoteChat entry.

| File (lines) | Selectors (block → count) |
|---|---|
| `home.css` (140) | entire file: `.today*` (93), `.home-welcome`, `.greet*`, `.daycount*`, `.nextmed*`, `.tmed*`, `.hcard*`, `.mood-card .mood-grid .mood`, `.chat-link`, `.contacts-w`, `.qcalls`, `.setup-line`, `.gnudge-line`, `.home-edit`; overrides of `.drow` inside `.nextmed` / `.tmed` |
| `solid.css` (355) | Home section (most of the file): `.today .today-hero .today-grid .today-main .today-side`, `.home-w`, `.home-edit`, `.gnudge*`, `.setup-line`, `.tmed*` (+ `.drow` overrides inside), `.contacts-w`, `.qcalls`, `.sos-btn`, `.tile`, `.hero-art*`, `.hcard*`, `.chat-link`, `.mood-grid`, `.hero-wrap`, `.app-shell[data-page='/'] .content` width |
| `redesign.css` (208) | `.hcard .tmed .nextmed .greet .daycount .mood-card .mood .home-edit .tile .reminder-warn .today-main .setup-line`; `.drow` overrides (13) |
| `screens.css` (614) | `.dayhero`, `.qcalls`, `.mood-card .mood-grid .mood .mood-done`, `.tile`, `.home-w`, `.tmeds`, `.ring-card` (Home + Medicines), `.remind-card` |
| `index.css` (2071) | `.hello*`, `.home-grid .home-w .home-today .w-head .w-link .w-edit .home-edit`, `.mood-card .mood-grid .mood .mood-done`, `.visit-w .vh .watch .watch-empty`, `.reminder*`, `.status* .bar* .stat* .quick* .quick-grid .nudge .glance*`, `.feeling`; glass-era tail: `.hello__*`, `.reminder*`, `.status__*`, `.bar*`, `.stat*`, `.quick*`, `.glance*`, `.nudge` |
| `phone.css` (341) | `.gnudge-line`, `.glance`, `.hello`, `.quick`, `.stat`, `.reminder` |

## Owner: Landing + Auth
`Landing, SignIn, ForgotPassword, ResetPassword, Onboarding, GuardianJoin` (+ GuardianCodeEntry, GoogleButton, InstallButton/InstallCard on these pages).

| File (lines) | Selectors |
|---|---|
| `marketing.css` (418) | entire file: `.mkt*` (own `--m-*` palette – should move onto the tokens), `.mkt-header .mkt-brand .mkt-nav .mkt-head-cta .mkt-btn* .mkt-hero .mkt-pill .grad .mkt-trustrow .dash* .ic .mkt-section .mkt-eyebrow .mkt-h2 .mkt-lede .feat-grid .feat .steps .step .show-grid .phone .trust-grid .trust .quote .cta-band .mkt-footer .mkt-helper .mkt-center-cta .mkt-disclaimer`, `.ob* .ob-choice(s) .ob-field .ob-input .ob-age(s) .ob-passwrap .ob-helpsteps .ob-or .google-btn .eye`; glass-era tail (gradients, aura, blur values – delete) |
| `index.css` | `.auth*` (in-app auth card), `.code-boxes`, `.install-steps .install-step .install-btn`, `.mkt-btn` (1 rule), glass tail `.auth__*` |
| `phone.css` | `.guardian-code*`, `.ob`, `.mkt-btn` |

## Owner: Medicines
`Medication, MedicineAsk, MedicineWizard, MedicineBatch, MedicinePhotoScan, MedicineInsights, MedCalendar, DoseHistory, AlertsSettings`.

| File (lines) | Selectors |
|---|---|
| `pages.css` (184) | `.cal*` (56), `.dayhead`, `.subhead`, `.adh*`, `.hist*`, `.chip` inside history, `.g-day .g-badge .g-dose` (DoseHistory) |
| `screens.css` | `.medhead*`, `.daystrip*`, `.ring-card*`, `.medlink*`, `.remind-card*`, `.subhead`, `.dayview*`, `.wiz`, `.today` (Medicines day) |
| `phone.css` | `.wiz*` (41), `.ac`, `.amountbox .stepper .tp* .linkbtn`, `.medrow .medlist .medbatch`, `.insights .insights-mini`, `.ns-*` (AlertsSettings), `.ready .ready-list .gdev`, `.dose-card .done-group`, `.cal*` (26), `.swatch`, `.g-badge .g-list` |
| `solid.css` | `.cal*` (18), `.med-split`, `.remind-line .remind-list .remind-card`, `.medlist`, `.wiz*`, `.app-shell[data-page='/medication']` width |
| `index.css` | `.cal*` (60) + glass tail `.cal*`, `.swatch(es)`, `.time-row`, `.g-badge`, `.dose` (1 rule), `.medrow__*`, `.adh__*`, `.ns-*` (glass tail), `.two-col`, `.timegrid` |

## Owner: Others
Appointments, Updates (diary), Health, Reports, Games / NewGames / GameArt, Profile (Settings), More, HowTo, Guardian, AccountGuardian.

| Screen | Where |
|---|---|
| Appointments | `pages.css`: `.vtint* .vquick* .vlist .vrow* .vempty .vdetail*`, `.app-shell[data-page='/appointments'] .topbar*`; `redesign.css`: `.vquick .vrow .vdetail`; `index.css` glass tail: `.appt__*` |
| Updates / diary | `screens.css`: `.updates-head .updates-empty .feel* .chatbar* .tl-day .timeline .tl*` (61); `phone.css`: `.tl*`, `.tl-day`, `.nchat`, `.assist`; `index.css`: `.timeline .tl* .updates-head .feeling`; `solid.css`/`redesign.css`: `.chatbar` |
| Health | `redesign.css`: `.hgrid .hcard2 .health-note .hl-pair .hl-unit .htrend .bars .hist .health .field .input--select`; `phone.css`: `.settings-group` |
| Reports | `redesign.css`: `.rep-include .rep-check .report* .report-controls`, print rules scoped to `.app-shell[data-page='/reports']` |
| Games / NewGames / GameArt | `games.css` (276) entire file: `.games .gstreak .gweek .ghero .gplay .hart .gart* .gfilter .glist .stat-tile(s) .ghead .gcat .grow`, `.app-shell[data-page='/games']` aura vars; `index.css`: `.level-grid .level-chip .play-head .game-progress .game-count .prompt-q .big-number .choice-grid .choice .feedback .cards-grid .flip .result .trend`, Part F block (new brain games: `.howto .ms .sd .ws .un .sr`), glass tail `.level-chip .choice .flip .big-number .stat-tile`; `solid.css`: `.games .gfilter .stat-tiles .section-head` |
| Profile / Settings | `screens.css`: `.me-card .settings-* .safety-tile(s) .pref-list .pref-card .menu-row .setting-row .choice-tile(s) .contrast-sample .theme-pic(s) .kind-row .g-banner .family-pic .g-lead .about-*`; `index.css`: `.profile-head .info-row .contact* .type-grid .type-chip .setting-row .complete .theme-grid .theme-swatch .avatar-edit .checklist .about-card`, glass tail `.menu-row .setting-row .contact* .theme-swatch .profile-head .account-card .progress-card`; `phone.css`: `.menu-row .setting-row .theme-* .type-* .contact(-list) .progress-card .account-card .fieldset .avatar-edit .checklist`; `redesign.css`: `.settings-home .rd-group .kind-row .me-row .hp-* .about-row .contact`; `solid.css`: `.pref-list .menu-row .setting-row .safety-tile` |
| More / HowTo | `phone.css`: `.more-list`; `index.css` Part F: `.howto*` |
| Guardian / AccountGuardian | `index.css`: `.g-account-*`, `.g-guest-account`, `.code-boxes`; the rest of `g-*` lives in `index.css`/`phone.css` (`.g-list .g-badge`); `.hero-empty` overrides in `phone.css` |

## Leftover shell-ish rules in old files (Home/Medicines agents may delete)
- `index.css`, `phone.css`, `solid.css`, `screens.css`, `pages.css`: `.topbar .install-btn`, `.topbar__tools`, `.topbar__add`, `.topbar__btn*` – the top bar no longer renders an install button, tools, or Add (Add moved to `.subbar__add`); these are dead and can be deleted.
- `redesign.css`: `.app-shell[data-page='/reports'] ...` print rules (Reports owner).
- `games.css`: `.app-shell[data-page='/games']` sets `--aura-*` (dead: `.ambient` is hidden).
