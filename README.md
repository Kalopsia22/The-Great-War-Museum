# The Great War Museum

An immersive digital museum and research archive exploring the history, battles, people, technology, and human experiences of the First and Second World Wars (1914–1945).

The project brings together an interactive historical atlas, chronological exploration, archival collections, virtual museum experiences, and an AI-assisted research interface. It is designed as a digital space for historical discovery and study—not as a celebration of warfare.

> **History is not merely something to read. It is a world to enter, examine, understand, and remember.**

## Contents

- [Project overview](#project-overview)
- [What you can explore](#what-you-can-explore)
- [Technology stack](#technology-stack)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Available scripts](#available-scripts)
- [Application routes](#application-routes)
- [AI research API](#ai-research-api)
- [Firebase and data security](#firebase-and-data-security)
- [Project structure](#project-structure)
- [Build and production](#build-and-production)
- [Historical integrity and responsible presentation](#historical-integrity-and-responsible-presentation)
- [Development notes](#development-notes)
- [Contributing](#contributing)
- [License](#license)

## Project overview

The Great War Museum is a browser-based historical experience covering **World War I (1914–1918)** and **World War II (1939–1945)**. Rather than presenting the subject as a conventional chronological article, the application offers multiple ways to navigate the period:

- Explore the wars and their collections.
- Move through events using a historical timeline.
- Investigate locations and campaigns through an atlas.
- Discover battles, historical figures, military technology, and civilian life.
- Examine documents, films, artefacts, and the post-war aftermath.
- Use an AI-assisted research interface to synthesise retrieved archival records.

The application is built with React and TypeScript, served through an Express server, and bundled with Vite.

## What you can explore

The application currently exposes the following areas:

| Area | Route | Purpose |
|---|---|---|
| Virtual Museum | `/` and `/museum` | Immersive museum experience |
| Archive home | `/archive` | Main archive landing page |
| World War I | `/ww1` | First World War collection |
| World War II | `/ww2` | Second World War collection |
| Timeline | `/timeline` | Chronological exploration |
| Historical Atlas | `/atlas` | Geographic exploration |
| Statistics | `/statistics` | Historical data and statistical views |
| Battles | `/battles` | Battle directory and individual battle views |
| People | `/people` | Historical people directory and individual profiles |
| Medals | `/medals` | Medals and decorations |
| Technology | `/technology` | Weapons, equipment, and technological developments |
| Life During War | `/life` | Civilian and everyday wartime experiences |
| Documents | `/documents` | Historical documents and archival material |
| Films | `/films` | Film and moving-image collection |
| Aftermath | `/aftermath` | Consequences and post-war developments |
| Research | `/research` | Research-oriented archive experience |
| About / CMS | `/about` and `/cms` | About information and content-management interface |
| Folio | `/folio` | Personal collection / visitor folio |

Some routes support individual records—for example, `/battles/<battle-id>` and `/people/<person-id>`.

The exact content available on each page depends on the records and assets included in the repository and any connected services.

## Technology stack

### Frontend

- **React 19** — component-based user interface.
- **TypeScript** — typed application code.
- **Vite 8** — development server and production bundler.
- **Tailwind CSS 4** — utility-first styling.
- **Motion** — interface transitions and animation.
- **Lucide React** — iconography.

### Maps, graphics, and data visualisation

- **MapLibre GL** — interactive mapping.
- **Three.js**
- **React Three Fiber**
- **React Three Drei** — 3D and spatial experiences.
- **TopoJSON Client** and **World Atlas** — geographic data handling.
- **Recharts** — charts and statistical visualisations.
- **GSAP** — animation tooling.

### Backend and services

- **Node.js** — server runtime.
- **Express** — application server and API routes.
- **Firebase** — client-side Firebase integration and Firestore rules.
- **Google GenAI SDK** — AI-assisted archival research.
- **dotenv** — local environment configuration.

## Getting started

### Prerequisites

Install:

- A modern version of **Node.js** compatible with the Vite version used by this project.
- **Bun** (recommended, because the repository includes `bun.lock`), or npm.
- Git.

### 1. Clone the repository

```bash
git clone https://github.com/Kalopsia22/The-Great-War-Museum.git
cd The-Great-War-Museum
```

### 2. Install dependencies

Using Bun:

```bash
bun install
```

Or using npm:

```bash
npm install
```

### 3. Configure environment variables

Create a local `.env` file from the example:

```bash
cp .env.example .env
```

Add the values required by the services you intend to use. See [Environment variables](#environment-variables).

### 4. Start the development server

Using Bun:

```bash
bun run dev
```

Or using npm:

```bash
npm run dev
```

The Express server starts on port `3000` by default. Open:

```text
http://localhost:3000
```

The development server runs Vite through Express middleware. This project uses that arrangement to serve the frontend and backend API from the same application process.

## Environment variables

The repository includes an `.env.example` file.

| Variable | Purpose | Required for |
|---|---|---|
| `GEMINI_API_KEY` | Google Gemini API key used by the AI research endpoint | AI research functionality |
| `APP_URL` | Public URL where the application is hosted; used for self-referential links and callback-related configuration | Hosting configurations that rely on it |
| `PORT` | Port used by the Express server; defaults to `3000` | Optional local/server configuration |
| `NODE_ENV` | Controls development versus production server behaviour | Set to `production` for production serving |

Example:

```env
GEMINI_API_KEY=your_gemini_api_key
APP_URL=http://localhost:3000
PORT=3000
```

**Keep secrets out of source control.** Do not commit your real `.env` file or expose private API keys in frontend code. In Google AI Studio deployments, configure secrets through the platform's Secrets settings where applicable.

The AI research endpoint returns a service-unavailable response when `GEMINI_API_KEY` is missing or still contains the example placeholder. The rest of the application can still be explored without that key.

## Available scripts

The scripts are defined in `package.json`.

| Command | Description |
|---|---|
| `bun run dev` / `npm run dev` | Starts the Express server with Vite middleware for development |
| `bun run build` / `npm run build` | Creates the production frontend build in `dist/` |
| `bun run preview` / `npm run preview` | Runs Vite's preview server for the built frontend |
| `bun run lint` / `npm run lint` | Runs the TypeScript compiler in no-emit mode |
| `bun run clean` / `npm run clean` | Removes `dist` and `server.js` |

`lint` currently runs `tsc --noEmit`; it is a TypeScript check rather than a full ESLint invocation.

## Application routes

The route handling is centralised in `src/App.tsx`. The application uses its archive router context to select the relevant page.

Examples:

```text
/
 /archive
 /ww1
 /ww2
 /timeline
 /atlas
 /battles
 /battles/<battle-id>
 /people
 /people/<person-id>
 /technology
 /life
 /documents
 /museum
 /films
 /aftermath
 /research
 /statistics
 /medals
 /folio
 /about
 /cms
```

Unknown paths currently fall back to the virtual museum view.

## AI research API

The Express server defines two API endpoints.

### `GET /api/health`

Returns a basic health response, including whether a Gemini API key appears to be configured.

Example:

```bash
curl http://localhost:3000/api/health
```

### `POST /api/research`

Accepts a historical research question and an optional set of retrieved archive records. The server passes this context to the configured Gemini model and requests a structured JSON response.

Example request:

```bash
curl -X POST http://localhost:3000/api/research \
  -H "Content-Type: application/json" \
  -d '{
    "query": "How did the experience of civilians change during the Second World War?",
    "records": []
  }'
```

The `records` array is limited to 12 items by the server. Each record can contain:

- `id`
- `entityType`
- `title`
- `date`
- `summary`
- `sourceCitation`
- `repository` (optional)

The response schema includes:

- `answer` — a concise research synthesis.
- `establishedFacts` — key historical facts.
- `historiographicalNotes` — contested interpretations and evidentiary limitations.
- `citedRecordIds` — IDs of supplied records referenced in the answer.
- `recommendedFollowUps` — suggested research questions.

The server-side research instructions explicitly prohibit fabricated archival references, quotations, and casualty statistics, and require distinctions between established facts and contested interpretations.

**Important:** This endpoint synthesises the records supplied to it; it does not, by itself, demonstrate that a comprehensive archival retrieval pipeline or external archive search is connected. The quality and traceability of its output depend on the provenance and accuracy of the records supplied by the application.

## Firebase and data security

The repository includes Firebase-related configuration and a Firestore ruleset:

- `firebase-applet-config.json`
- `firebase-blueprint.json`
- `firestore.rules`
- `security_spec.md`

The Firestore rules adopt a default-deny approach and define access controls for visitor collections and artefact notes. The rules are designed to restrict personal collection data to the authenticated, email-verified owner.

The accompanying security specification documents expected protections, including:

- Owner-only access to visitor collection data.
- Validation and size limits for saved artefact IDs.
- Restrictions on fields that can be written.
- Immutable ownership and creation metadata.
- Limits on note text and document IDs.
- Protection against orphaned notes and cross-user access.

Before deploying, configure the Firebase project and verify that the deployed Firestore rules match the application's actual data model. A rules file in the repository does not by itself prove that the rules have been deployed or that every application workflow has been security-tested.

## Project structure

The repository's top-level structure includes:

```text
The-Great-War-Museum/
├── public/
│   └── assets/
│       └── aistudio/
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   ├── components/
│   ├── context/
│   ├── pages/
│   └── ...
├── .env.example
├── .gitignore
├── bun.lock
├── eslint.config.mjs
├── firebase-applet-config.json
├── firebase-blueprint.json
├── firestore.rules
├── index.html
├── metadata.json
├── package.json
├── security_spec.md
├── server.ts
├── tsconfig.json
└── vite.config.ts
```

The `src/` directory contains the React application, including page components, shared interface components, and context providers. The Express server and API are defined in `server.ts`.

## Build and production

Create a production build:

```bash
npm run build
```

Start the server in production mode:

```bash
NODE_ENV=production npm start
```

The production server serves the generated `dist/` directory and falls back to `index.html` for application routes.

For a deployment, configure the hosting environment with the required environment variables, ensure the build runs as part of deployment, and confirm that the server process is exposed on the platform-provided port. The application should be tested on the actual target host, particularly for deep links, API routes, Firebase access, and any OAuth or callback flows.

## Historical integrity and responsible presentation

The subject matter spans global conflict, genocide, occupation, mass displacement, and civilian suffering. Historical presentation should remain evidence-led and respectful.

When contributing content:

1. Attribute archival documents, photographs, maps, quotations, and statistics to their sources.
2. Distinguish contemporary records from later interpretations and reconstructions.
3. Identify uncertainty, disagreement, and gaps in the historical record.
4. Do not invent citations, archival identifiers, quotations, or casualty figures.
5. Avoid glorifying violence, extremist movements, or perpetrators.
6. Present atrocities and civilian suffering with appropriate context and care.
7. Make the provenance and rights status of media clear wherever possible.

AI-generated research should be treated as an aid to discovery, not as a substitute for source verification.

## Development notes

- The project uses an Express server that mounts Vite middleware in development.
- The Vite configuration includes a build step that copies `src/assets` into the production output. Preserve this behaviour if changing the build configuration, because some assets are referenced through root-relative paths.
- The application includes reduced-motion-aware page transitions in its router shell; check individual animation components when changing motion behaviour.
- `server.ts` currently configures the research model as `gemini-4-hydrogen`. Confirm model availability and access in the target Google AI environment before deployment.
- The repository contains Firebase configuration and rules, but deployment and production readiness should be validated separately.

## Contributing

Contributions that improve historical accuracy, accessibility, research traceability, usability, and maintainability are welcome.

A useful contribution should:

1. Explain the historical or technical problem being addressed.
2. Cite reliable sources for historical content changes.
3. Keep archival provenance and uncertainty visible.
4. Avoid introducing unsupported historical claims.
5. Include clear reproduction or testing steps for technical changes.

For substantial changes, open an issue or discuss the proposed approach before submitting a pull request.

## License

The application source files identify the **Apache License 2.0** SPDX identifier in at least one source file. However, a repository-wide `LICENSE` file was not visible in the repository listing at the time this README was prepared. Confirm the intended repository-wide licensing and add the appropriate `LICENSE` file before redistributing the project.

Historical photographs, documents, maps, and other media may have separate rights and usage conditions. The source-code license should not be assumed to cover third-party archival material.
