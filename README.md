# ResourceIQ — AI-Powered Smart Resource Allocation Platform

ResourceIQ is a production-grade, real-time platform that helps NGOs and social impact organizations intelligently allocate volunteers to community needs using Google Gemini AI. It ingests scattered field data, classifies urgency with AI, matches volunteers using a 5-factor composite algorithm, and gives coordinators a live operations dashboard with automated dispatch and AI-generated impact reports.

**Built for Google Solution Challenge 2026 · Build with AI track**

---

## Problem & Solution

**Problem:** Local NGOs collect community needs data through paper surveys and field reports. This data is scattered, making it impossible to see urgent needs clearly or match available volunteers to where they are needed most.

**Solution:** ResourceIQ provides:
1. Multi-source data ingestion (CSV upload, manual entry)
2. Gemini AI classification — urgency scoring, deduplication, situation briefs
3. Composite volunteer matching (skill × proximity × availability × performance)
4. Live coordinator dashboard with real-time KPIs and charts
5. One-click volunteer dispatch with email/SMS notifications
6. AI-generated PDF impact reports for donors

---

## Architecture

```mermaid
graph TD
    subgraph Client ["Firebase Hosting (React 18 + Vite)"]
        FE[React App\nRedux + Tailwind CSS]
    end

    subgraph CloudRun ["Cloud Run (Node 18 + Express + TypeScript)"]
        API[REST API + SSE]
        GS[GeminiService]
        NC[NeedsClassifier]
        ME[MatchingEngine]
        FS[FirestoreService]
        SS[StorageService]
        RG[ReportGenerator]
        DS[Dispatcher]
    end

    subgraph GCP ["Google Cloud Platform"]
        Firestore[(Cloud Firestore)]
        GCS[(Cloud Storage)]
        SM[(Secret Manager)]
        Gemini[Gemini API\ngemini-1.5-pro]
    end

    subgraph Firebase ["Firebase"]
        FBAuth[Firebase Auth]
    end

    FE -->|HTTPS + JWT| API
    API --> GS --> Gemini
    API --> NC --> GS
    API --> ME
    API --> FS --> Firestore
    API --> SS --> GCS
    API --> RG --> GS
    API --> DS -->|Email/SMS| External[SendGrid / Twilio]
    FE --> FBAuth
    API --> SM
```

---

## Google Cloud Services Used

| Service | Purpose |
|---------|---------|
| **Cloud Run** | Serverless backend — auto-scaling, managed TLS, min 1 instance |
| **Cloud Firestore** | Real-time NoSQL database — needs, volunteers, tasks, activity feed |
| **Cloud Storage** | CSV/Excel upload storage + generated PDF reports |
| **Cloud Secret Manager** | All API keys and credentials — never hardcoded |
| **Firebase Authentication** | JWT-based auth with Coordinator/Volunteer RBAC |
| **Firebase Hosting** | CDN-backed React frontend with SPA rewrites |
| **Google Gemini API** | AI engine — classification, situation briefs, chat, impact reports |
| **Cloud Logging** | Structured logs from Cloud Run |

---

## Gemini AI Integration

### 4 Call Patterns

**1. Needs Classification** (`GeminiService.classifyNeed`)
- Input: Raw need description, location, population
- Output: `{ category, urgencyScore (0-100), reasoning, isDuplicate, mergeWith }`
- Features: 10s timeout, 1 retry, JSON-mode prompting

**2. Community Situation Brief** (`GeminiService.generateSituationBrief`)
- Input: Top 10 active needs sorted by urgency
- Output: 150-word executive summary in 3 paragraphs
- Triggered: On dashboard load and when needs change by >10

**3. Chat Assistant — Streaming** (`GeminiService.streamChatResponse`)
- Input: Conversation history + live needs/volunteer context
- Output: SSE token stream via `generateContentStream()`
- Context: Active needs summary + volunteer roster injected as system message

**4. Impact Report Narrative** (`GeminiService.generateImpactNarrative`)
- Input: Monthly aggregated metrics (beneficiaries, hours, categories)
- Output: Formatted markdown → PDF via pdfkit

---

## Volunteer Matching Algorithm

```
Match Score = (skill_compatibility × 0.35)
            + (geographic_proximity × 0.25)
            + (availability_overlap × 0.25)
            + (past_performance × 0.15)
```

- **Skill compatibility**: Jaccard similarity between volunteer skills and need category requirements
- **Geographic proximity**: `1 - clamp(haversineKm / 50, 0, 1)`
- **Availability overlap**: Fraction of 40-hour week covered by volunteer schedule
- **Past performance**: Rolling average of star ratings normalized to [0, 1]; default 0.5

---

## Local Development Setup

### Prerequisites
- Node.js 18+
- Docker (for backend containerization)
- Google Cloud SDK (`gcloud`)
- Firebase CLI (`npm install -g firebase-tools`)
- A GCP project with Firestore, Storage, Secret Manager, and Gemini API enabled
- A Firebase project with Authentication enabled

### 1. Clone and install

```bash
git clone https://github.com/your-org/resourceiq.git
cd resourceiq

# Backend
cd backend && npm install

# Frontend
cd ../frontend && npm install
```

### 2. Configure environment variables

**Backend** — copy `.env.example` to `.env`:
```bash
cp backend/.env.example backend/.env
```

Fill in:
```env
GEMINI_API_KEY=your_gemini_api_key
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@your-project.iam.gserviceaccount.com
GCS_BUCKET_NAME=resourceiq-uploads
PORT=8080
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
SENDGRID_API_KEY=your_sendgrid_key
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_PHONE_NUMBER=+1234567890
```

**Frontend** — copy `.env.example` to `.env.local`:
```bash
cp frontend/.env.example frontend/.env.local
```

Fill in your Firebase project config values.

### 3. Start Firestore emulator (optional for local dev)

```bash
firebase emulators:start --only firestore
```

### 4. Run development servers

```bash
# Terminal 1 — Backend
cd backend && npm run dev

# Terminal 2 — Frontend
cd frontend && npm run dev
```

Frontend: http://localhost:3000  
Backend: http://localhost:8080  
Health check: http://localhost:8080/health

---

## Cloud Deployment

### Backend — Google Cloud Run

#### 1. Set up Secret Manager

```bash
# Create all required secrets
gcloud secrets create GEMINI_API_KEY --data-file=- <<< "your_key"
gcloud secrets create SENDGRID_API_KEY --data-file=- <<< "your_key"
gcloud secrets create TWILIO_ACCOUNT_SID --data-file=- <<< "your_sid"
gcloud secrets create TWILIO_AUTH_TOKEN --data-file=- <<< "your_token"
gcloud secrets create TWILIO_PHONE_NUMBER --data-file=- <<< "+1234567890"
gcloud secrets create FIREBASE_SERVICE_ACCOUNT_JSON --data-file=service-account.json
```

#### 2. Deploy to Cloud Run

```bash
cd backend

gcloud run deploy resourceiq-backend \
  --source . \
  --region us-central1 \
  --platform managed \
  --allow-unauthenticated \
  --min-instances 1 \
  --max-instances 10 \
  --timeout 60s \
  --set-env-vars "PROJECT_ID=your-project-id,BUCKET_NAME=resourceiq-uploads,NODE_ENV=production" \
  --set-secrets "GEMINI_API_KEY=GEMINI_API_KEY:latest,SENDGRID_API_KEY=SENDGRID_API_KEY:latest,TWILIO_ACCOUNT_SID=TWILIO_ACCOUNT_SID:latest,TWILIO_AUTH_TOKEN=TWILIO_AUTH_TOKEN:latest,TWILIO_PHONE_NUMBER=TWILIO_PHONE_NUMBER:latest,FIREBASE_SERVICE_ACCOUNT_JSON=FIREBASE_SERVICE_ACCOUNT_JSON:latest"
```

#### 3. Grant IAM permissions to Cloud Run service account

```bash
PROJECT_ID=your-project-id
SA="serviceAccount:$(gcloud run services describe resourceiq-backend --region us-central1 --format='value(spec.template.spec.serviceAccountName)')"

gcloud projects add-iam-policy-binding $PROJECT_ID --member=$SA --role=roles/datastore.user
gcloud projects add-iam-policy-binding $PROJECT_ID --member=$SA --role=roles/storage.objectAdmin
gcloud projects add-iam-policy-binding $PROJECT_ID --member=$SA --role=roles/secretmanager.secretAccessor
```

### Frontend — Firebase Hosting

```bash
cd frontend

# Build with production env vars
VITE_API_BASE_URL=https://resourceiq-backend-xxx-uc.a.run.app \
VITE_FIREBASE_API_KEY=xxx \
VITE_FIREBASE_AUTH_DOMAIN=xxx.firebaseapp.com \
VITE_FIREBASE_PROJECT_ID=xxx \
npm run build

# Deploy
firebase deploy --only hosting
```

---

## Testing

```bash
# Backend unit tests (includes property-based tests with fast-check)
cd backend && npm run test:unit

# Backend integration tests
cd backend && npm run test:integration

# Frontend unit tests
cd frontend && npm run test:unit
```

Property-based tests use [fast-check](https://github.com/dubzzz/fast-check) with 100 iterations minimum. They verify:
- Match score weighted-sum invariant
- CSV round-trip preservation
- Task status transition enforcement
- Rolling performance average normalization
- Urgency score → color band mapping

---

## Sample Data

`demo/sample-needs-data.csv` contains 50 realistic community need records across all 7 categories (Food, Medical, Education, Shelter, Mental Health, Infrastructure, Employment) with varied urgency levels and geographic locations across the United States. Includes 2 intentionally invalid rows to demonstrate error handling.

**To test the full flow:**
1. Sign in as a Coordinator
2. Go to Needs → Bulk Upload → upload `sample-needs-data.csv`
3. Watch AI classification run (check Needs list for urgency scores)
4. Click any need → view volunteer matches
5. Dispatch a volunteer → check email notification
6. Go to AI Advisor → ask "Which area needs the most attention?"
7. Go to Impact → Generate Report → download PDF

---

## Live Demo

🌐 **Demo URL:** https://resourceiq-demo.web.app *(replace with your Firebase Hosting URL)*

🎥 **Demo Video:** [Watch on YouTube](https://youtube.com/watch?v=placeholder) *(replace with your video link)*

---

## Team

| Name | Role |
|------|------|
| [Your Name] | Full-Stack Engineer & AI Architect |
| [Team Member 2] | Frontend Developer |
| [Team Member 3] | Backend Developer |
| [Team Member 4] | Product & UX |

**Institution:** [Your University/Organization]  
**Country:** [Your Country]

---

## License

MIT License — see [LICENSE](LICENSE) for details.

---

*Built with ❤️ for the Google Solution Challenge 2026*
