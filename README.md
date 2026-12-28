<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/NyPadilha/NyPadilha/main/art/seikatsu-cathedral.svg">
  <img alt="Seikatsu: the eight sections of the app, drawn as stained glass in the Cathedral theme and as illuminated initials in the Scriptorium theme" src="https://raw.githubusercontent.com/NyPadilha/NyPadilha/main/art/seikatsu-scriptorium.svg" width="100%">
</picture>

# Seikatsu

*Seikatsu* (生活) is Japanese for everyday life, and this is a desktop app for running one: money and investments, books, what to watch, health, training, travels and goals, around a planner for the day. Everything is kept in one SQLite file on your own computer. There is no account, no server and no cloud.

It comes in two themes, switched from the title bar. Each page is drawn for both, not recoloured:

- **Cathedral**: dark dressed stone, stained glass and gold.
- **Scriptorium**: a vellum page, pigments, gold leaf and red rubrics.

> [!NOTE]
> Seikatsu is made for one person's life in Brazil. Money is in reais, and the investment pages follow B3 and Brazilian income tax rules. It is developed and used on Windows.

## What's inside

| Page | What it does |
| --- | --- |
| **Home** | A 24-hour ring with the day's plan (weekday and weekend modes, fasting windows included), what is happening now, the books you are reading, the week's workouts, and a window into every section. |
| **Watchlist** | Anime, series and movies in one grid. Fetches the current anime season from MyAnimeList, adds a show from its MyAnimeList link, and marks what you watch alone or together. |
| **Books** | The reading list and history, a reading calendar, and a pace calculator: how many pages a day finish a book by a given date. |
| **Finance** | Daily income, expenses and transfers between accounts, recurring bills, a budget split into groups, the year's cash flow, debts and money owed to you, account balances. Transactions export to CSV. |
| **Investments** | The portfolio against its target allocation, stocks and FIIs, fixed income, crypto, trades and earnings, monthly results, net worth, a retirement plan, and taxes: the monthly DARF, with losses carried forward. Trades can be read straight from a brokerage note PDF. |
| **Health** | Weight, waist and height over time, with BMI drawn against its bands. |
| **Travels** | Trips on a world map, from planning to completed, with links to visa and entry requirements. |
| **Training** | Workout programs and their exercises, laid out on the week. |
| **Goals** | Short-term and annual goals. A goal can follow the app's own numbers (books read, portfolio, net worth, money invested this year) or be updated by hand. Plus a setup list and buy and sell lists. |
| **Settings** | Database backup, CSV export, the brapi.dev token for live prices, and Google Calendar sync. |

## Your data

The database is one file, `app.db`. On Windows it lives in `%APPDATA%\com.nycolas.seikatsu\`, and Settings shows the exact path. Back it up from **Settings → Back up the database**.

The app goes online only for these, each when you use the feature:

| Service | Used for |
| --- | --- |
| [MyAnimeList](https://myanimelist.net) | the current anime season and a show's details, read from its public pages |
| [brapi.dev](https://brapi.dev) | stock and FII prices, IBOV and IFIX. Needs a free token, entered in Settings. |
| [CoinGecko](https://www.coingecko.com) | crypto prices |
| [AwesomeAPI](https://docs.awesomeapi.com.br) | the dollar rate (USD/BRL) |
| [Banco Central do Brasil](https://www.bcb.gov.br) | the CDI rate |
| [IBGE](https://www.ibge.gov.br) | monthly IPCA inflation |
| [Nominatim](https://nominatim.org) and Esri | place search and map tiles on Travels |
| Google Calendar and Tasks | optional. Mirrors trips, goal deadlines, DARF due dates, workouts and the daily reading pace into a "Seikatsu" calendar; money stays out of it. You bring your own OAuth client, and the steps are in Settings. |

## Installing

Download the installer from [Releases](https://github.com/NyPadilha/seikatsu/releases): `seikatsu_<version>_x64-setup.exe` for Windows (an `.msi` is there too). Some releases also carry a build for Apple-silicon Macs, which isn't tested.

The installer isn't code-signed, so Windows may say "Windows protected your PC". Choose **More info → Run anyway**.

Reading password-protected brokerage notes needs [qpdf](https://qpdf.sourceforge.io) installed and on your `PATH`.

## Working on it

You need [Node.js](https://nodejs.org) 20.19+ or 22.12+, [Rust](https://rustup.rs) stable, and Tauri's [prerequisites](https://v2.tauri.app/start/prerequisites/) for your system (on Windows, the Microsoft C++ Build Tools).

```sh
npm install
npm run start          # the app with hot reload; the first run compiles Rust for a few minutes
npm run tauri build    # an installer, in src-tauri/target/release/bundle/
```

`npm run dev` starts only the Vite server, and in a plain browser the pages can't reach the database.

Pushing the `release` branch makes GitHub Actions build the installers and attach them to a draft release, which goes public once it's published by hand.

## Checks

There are no tests yet. Before committing:

```sh
npx tsc --noEmit
npx biome check src
cd src-tauri && cargo check
```

## How it's laid out

```text
src/
  pages/            one file per page; Finance and Investments keep their tabs in a folder
  components/       the parts of each page, by section
    art/            the shared drawings: arches, stained glass, illuminated initials, the goose
  services/         the calculations (budget, taxes, portfolio, reading pace) and db/ for the SQL
  styles/           one stylesheet per page, plus the themes, materials and chart partials
  hooks/            small React hooks
  types/            the shapes of the data
src-tauri/src/
  main.rs           registers the plugins and commands
  migrations.rs     the database schema
  commands/         backup, Google sync, market data, anime and brokerage-note commands
  scrapers/         MyAnimeList pages and brokerage-note PDFs
  decryptors/       opens password-protected PDFs with qpdf
```

## Changing the schema

The whole schema is a single migration in `src-tauri/src/migrations.rs`, version 1. SQLite keeps a checksum of every migration it has run, so a migration that has been applied can't be edited. To change the schema, add version 2 after it.

`npm run start` rebuilds the app whenever a Rust file changes, and the rebuilt app runs any new migration on your real database straight away. Back up `app.db` before you save a new migration.

## Made with

[Tauri](https://tauri.app), [React](https://react.dev), [Vite](https://vite.dev), [Sass](https://sass-lang.com), [Leaflet](https://leafletjs.com) and [Lucide](https://lucide.dev) icons. On the Rust side: [Tokio](https://tokio.rs), [reqwest](https://crates.io/crates/reqwest), [scraper](https://crates.io/crates/scraper) and [pdf-extract](https://crates.io/crates/pdf-extract). The type is Cormorant Garamond, EB Garamond, IM Fell English and UnifrakturMaguntia, by way of [Fontsource](https://fontsource.org), all under the SIL Open Font License.
