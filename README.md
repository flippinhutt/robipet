# 🐾 RobiPet - Complete Digital Pet Health Portfolio

<div align="center">

![RobiPet Logo](public/ghimages/logo.png)

[![License](https://img.shields.io/badge/license-polyform-blue.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-18.x-61DAFB?logo=react)](https://reactjs.org/)
[![Astro](https://img.shields.io/badge/Astro-5.x-FF5E00?logo=astro)](https://astro.build/)
[![PHP](https://img.shields.io/badge/PHP-8.x-777BB4?logo=php)](https://www.php.net/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript)](https://www.typescriptlang.org/)

**The all-in-one digital health portfolio for your beloved pets** 🏥

[Demo](https://robi.pet/) • [Documentation](https://robi.pet/docs) • [Report Bug](https://github.com/anghios/robipet/issues) • [Request Feature](https://github.com/anghios/robipet/issues)

</div>

---

## ✨ Why RobiPet?

Managing your pet's health shouldn't be complicated. **RobiPet** transforms the way you track your pet's medical history, vaccinations, and vital information - all in one beautiful, intuitive interface.

<div align="center">

![Dashboard](public/ghimages/4.png)

</div>

### 🎯 Key Features

- **📱 Complete Health Dashboard** - All your pet's information at your fingertips
- **💉 Smart Vaccination Tracking** - 1 or 3 year expiry per vaccine, alerts when a vaccine expires or is about to
- **🔗 Vaccine Aliases** - "Rabies" and "Rabies vaccine", or "DHPP" and "Distemper", count as one vaccine
- **🤖 AI Document Scanning** - Upload a vaccine card or vet report and an AI vision model suggests the records to add. Nothing changes until you approve it
- **📊 Weight & Growth Monitoring** - Track your pet's development over time
- **📄 Document Management** - Store certificates, medical reports, and insurance (images and PDFs)
- **🏠 Home Assistant** - Read-only sensors for vaccines, weight, medications and vet visits
- **🩺 Vet Report** - One printable page with vaccines, medications, visits and weights. Save it as PDF to share with your vet
- **🌐 Multi-Language Support** - English, Spanish and German
- **📱 Mobile-First Design** - Perfect on any device, anywhere

## 🚀 Quick Start

### 🔑 Default Credentials

**For first-time installation, use these credentials to log in:**

- **Username:** `admin`
- **Password:** `admin123`

⚠️ **Important:** After your first login, go to Settings and change your username, role, and password immediately for security.

### 🐳 Using Docker Compose (Recommended)

1. Download [docker-compose.yml](docker-compose.yml) and [.env.example](.env.example) into one folder
2. Copy `.env.example` to `.env` and set `JWT_SECRET` (generate one with `openssl rand -base64 32`)
3. Run `docker compose up -d`
4. Open `http://localhost:29724`

The compose file uses `ghcr.io/flippinhutt/robipet:latest` (amd64 and arm64), built by GitHub Actions on every push to `main`.
To update: `docker compose pull && docker compose up -d`. Your data lives in the `sqlite_data` volume and survives updates.

Or with `docker run`:

```bash
docker run -d \
  --name robipet \
  -p 29724:8081 \
  -v robipet_sqlite_data:/var/www/html/db \
  -e JWT_SECRET=your_secure_random_key_here \
  --restart unless-stopped \
  ghcr.io/flippinhutt/robipet:latest
```

### ⚙️ Configuration (`.env`)

All settings live in `.env` next to `docker-compose.yml` (copy `.env.example`; `.env` is git-ignored).

| Variable | Required | What it does |
|----------|----------|--------------|
| `TZ` | No | Time zone for "today" in expiry alerts and Home Assistant, e.g. `America/Chicago`. Default `UTC` |
| `JWT_SECRET` | **Yes** | Signs login tokens. `openssl rand -base64 32` |
| `AI_VISION_BASE_URL` | No | OpenAI-compatible server for document scanning, e.g. `http://host.docker.internal:11434/v1` (Ollama). Empty = off |
| `AI_VISION_MODEL` | No | Default vision model. An admin can also pick one in Settings |
| `AI_VISION_API_KEY` | No | Only for servers that need a key (OpenAI, OpenRouter). Ollama needs none |
| `HA_API_TOKEN` | No | Read-only token for Home Assistant. `openssl rand -hex 32`. Empty = off |

After changing `.env`, run `docker compose up -d` to apply it.

### 🔒 Security

**⚠️ You MUST set `JWT_SECRET`.** Without it RobiPet uses a built-in default key, and anyone who knows it can forge logins.

- Never share or commit your `JWT_SECRET` or `HA_API_TOKEN`
- Use a different key for each environment
- Changing `JWT_SECRET` logs everyone out; do it right away if the key leaks
- Don't expose RobiPet to the internet without a reverse proxy with HTTPS

### 🤖 AI Document Scanning

When you upload a document (JPG, PNG, GIF, WebP or PDF, first 4 pages; DOC, DOCX and TXT are stored but not scanned), RobiPet sends it to your vision model and shows the suggestions in a review window:

- **Pet details:** color, microchip number and birth date. Name and breed are never changed.
- **New records:** vaccines (with 1 or 3 year expiry buttons), weights, dewormings, medications and vet visits. Vaccines you already recorded on the same date are hidden.

Every suggestion starts unticked. Nothing is saved until you tick it and press Apply.

Setup:
1. Run any OpenAI-compatible server with a vision model. Ollama works: `ollama pull gemma4:e4b` (`qwen3.5:9b` also tested)
2. Set `AI_VISION_BASE_URL` in `.env` (and `AI_VISION_MODEL`, or pick the model later)
3. As admin, open **Settings > General > AI vision model**. With Ollama, the list shows only the models that support images

### 💉 Vaccine Expiry and Aliases

- Each vaccine has a **next due date**. Use the **1 year** / **3 years** buttons in the vaccine form.
- **Settings > General > Vaccine expiry reminder** sets how many days before expiry RobiPet warns you (Off, 7, 14, 30, 60 or 90; default 30). Expired vaccines always show an alert.
- **Settings > General > Vaccine aliases** groups names that mean the same vaccine, one group per line:
  ```
  Rabies = rabia, tollwut
  DHPP = distemper, da2pp, dapp, dhp, dhlpp
  ```
  The list shows one row per vaccine with its latest dose; earlier doses fold under it. Only the latest dose counts for expiry, so a booster clears the alert of the old dose.

### 🏠 Home Assistant

RobiPet exposes a read-only summary of every pet at `GET /api/ha/summary`. It's off by default.

1. Generate a token (`openssl rand -hex 32`) and set `HA_API_TOKEN=...` in `.env`, then `docker compose up -d`.
2. In Home Assistant `secrets.yaml`: `robipet_token: "Bearer <your token>"`
3. In `configuration.yaml` (one block per pet, `pets[0]` is the first pet):

```yaml
rest:
  - resource: http://<robipet-host>:29724/api/ha/summary
    headers:
      Authorization: !secret robipet_token
    scan_interval: 900
    sensor:
      - name: "Robi next vaccine"
        value_template: "{{ value_json.pets[0].next_vaccine.due_date if value_json.pets[0].next_vaccine else none }}"
        device_class: date
        json_attributes_path: "$.pets[0]"
        json_attributes: [next_vaccine, overdue_vaccines, expiring_vaccines, active_medications, microchip]
      - name: "Robi weight"
        value_template: "{{ value_json.pets[0].weight_kg }}"
        unit_of_measurement: kg
      - name: "Robi pending items"
        value_template: "{{ value_json.pets[0].pending_items }}"
```

Each pet has: `id, name, species, breed, color, microchip, birth_date, age_years, weight_kg, weight_date, next_vaccine {name, due_date}, overdue_vaccines, expiring_vaccines, next_deworming_date, overdue_dewormings, active_medications [{name, dosage, frequency_hours}], next_vet_visit, last_vet_visit, documents_count, pending_items`. Counts follow the same rules as the app's alerts, including the vaccine reminder window and aliases from Settings.

The token only works on `GET /api/ha/*`; it can't write or reach users or settings. Keep it in `secrets.yaml`.

### 🩺 Vet Report

On a pet's summary page, click **Vet report**. It shows the pet's details, active medications, every vaccine, vet visits, dewormings and the last 12 weights. Click **Print / Save as PDF** and choose "Save as PDF" in the print dialog to get a file you can email to your vet.

### 🛠️ Development

<details>
<summary>Click for manual setup</summary>

#### Prerequisites
- Node.js 22+ (CI uses 24)
- PHP 8.2+ with `pdo_sqlite`
- `pdftoppm` (poppler-utils), only for AI scanning of PDFs

#### Steps
```bash
git clone https://github.com/flippinhutt/robipet.git
cd robipet
npm install

npm run dev          # Frontend (http://localhost:3000)
npm run phpdev       # Backend API (http://localhost:8081)
```

#### Checks
```bash
npm run check:utils    # vaccine expiry and alias self-checks
php api/ha.check.php   # Home Assistant summary self-check
```

#### Build a local Docker image
```bash
npm run build                      # the Dockerfile copies dist/
docker build -t robipet:local .
```
Then set `image: robipet:local` in `docker-compose.yml`.

#### CI
`.github/workflows/docker-image.yml` runs the checks and builds the image on every push and pull request.
Pushes to `main` publish `latest`; tags like `v2.1.0` also publish `2.1.0` and `2.1`.

</details>

## 🏗️ Tech Stack

<table>
<tr>
<td align="center" width="96">
<img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/react/react-original.svg" width="48" height="48" alt="React" />
<br>React
</td>
<td align="center" width="96">
<img src="https://astro.build/favicon.svg" width="48" height="48" alt="Astro" />
<br>Astro
</td>
<td align="center" width="96">
<img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/typescript/typescript-original.svg" width="48" height="48" alt="TypeScript" />
<br>TypeScript
</td>
<td align="center" width="96">
<img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/php/php-original.svg" width="48" height="48" alt="PHP" />
<br>PHP
</td>
<td align="center" width="96">
<img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/sqlite/sqlite-original.svg" width="48" height="48" alt="SQLite" />
<br>SQLite
</td>
</tr>
</table>

- **Frontend**: Astro 5.x with React 18 integration for blazing-fast performance
- **Backend**: PHP 8.x REST API with robust validation
- **Database**: SQLite for lightweight, serverless storage
- **Styling**: Tailwind CSS for beautiful, responsive design
- **State Management**: React Hooks & Context API
- **Build Tool**: Vite for lightning-fast HMR

## 📸 Screenshots

<div align="center">

### Pet Dashboard
![Pet Dashboard](public/ghimages/1.png)

### Vaccination Timeline
![Vaccination Timeline](public/ghimages/2.png)

### Document Management
![Document Management](public/ghimages/3.png)

</div>

## 🎨 How It Works

RobiPet seamlessly integrates with your daily routine:

1. **📝 Add Your Pet** - Quick setup with essential information
2. **📸 Upload Documents** - Snap photos of vaccination cards, certificates
3. **🤖 Review AI Suggestions** - Approve the records the AI found in the document
4. **📊 Track Progress** - Monitor health trends over time

## 📊 Roadmap

- [x] Core pet information management
- [x] Vaccination tracking with alerts
- [x] Weight monitoring
- [x] Document storage
- [x] Multi-pet support
- [ ] Mobile app (React Native)
- [ ] Cloud sync & backup
- [ ] Social features (share pet profiles)
- [x] AI document scanning (suggestions need your approval)
- [x] Home Assistant integration (read-only)
- [ ] AI-powered health insights
- [x] Export to PDF reports (print / save as PDF)
- [x] Share with vets - Export reports for veterinary visits
- [ ] Calendar integration
- [ ] Notifications via email or another app like ntfy.sh

## 📝 License

This project is licensed under the PolyForm Noncommercial License 1.0.0 - see the [LICENSE](LICENSE) file for details.

This means you can use RobiPet for any noncommercial purpose, including personal use, research, hobby projects, and use by charitable/educational organizations. Commercial use requires separate licensing.

## 💬 Support

Need help? We're here for you!

- 📧 Email: nestor@banshee.pro
- 💬 Discord: [Join our community](https://discord.gg/mrBTb9pNqm)
- 📚 Documentation: [robi.pet/docs](https://robi.pet/docs)
- 🐛 Issues: [GitHub Issues](https://github.com/anghios/robipet/issues)
- ❤️ Donations: [robi.pet/donate/](https://robi.pet/donate/)

---

<div align="center">

Made with ❤️ by pet lovers, for pet lovers

⭐ **Star us on GitHub** — it motivates us a lot!

![Logo](public/ghimages/logo.png)

</div>
