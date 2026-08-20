# 📱 WhatsApp Chatbot Template (TypeScript & Meta Cloud API)

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-20+-green.svg)](https://nodejs.org/)
[![Meta Cloud API](https://img.shields.io/badge/WhatsApp%20Cloud%20API-v20.0-25D366.svg)](https://developers.facebook.com/docs/whatsapp/cloud-api)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A production-ready, extensible **WhatsApp Chatbot Boilerplate & Template** built with **TypeScript**, **Node.js/Express**, and the official **Meta WhatsApp Cloud API (Graph API v20.0+)**. 

Equipped with a built-in **Interactive Web Chat Simulator UI** for rapid local development and testing without needing live Meta credentials upfront.

---

## 🌟 Highlights & Features

- ⚡ **Official Meta WhatsApp Cloud API**: Built natively for Meta's official Graph API v20.0+. No unofficial web-scrapers or ban risks.
- 💬 **Interactive Web Simulator UI (`/simulator`)**: Real-time WhatsApp Web emulator to test button clicks, interactive lists, form flows, and inspect live JSON payloads directly in your browser.
- 🎯 **State Machine & Flow Engine**: Robust conversation state management (Main Menu, Services Catalog, Multi-Step Form validation, Agent handoff).
- 🧠 **Plug-and-Play AI Assistant**: Integrated support for Google **Gemini** & **OpenAI GPT-4o** with contextual conversation memory and fallback logic.
- 🔒 **Security First**: Cryptographic `X-Hub-Signature-256` HMAC-SHA256 signature verification, helmet headers, and express rate-limiting.
- 🐳 **Docker & Production Ready**: Multi-stage Dockerfile, `docker-compose.yml`, health probes (`/health`, `/ready`), and GitHub Actions CI workflow.
- 🧪 **Full Test Suite**: Unit and integration tests covering webhook verification challenge, token authentication, and flow transitions.

---

## 🏗️ Architecture

```mermaid
sequenceDiagram
    autonumber
    actor User as WhatsApp User
    participant Meta as Meta Cloud Platform
    participant Bot as WhatsApp Bot Server (Express)
    participant Flow as State & Flow Engine
    participant AI as AI Engine (Gemini/OpenAI)

    User->>Meta: Sends Message ("hi" / Button click)
    Meta->>Bot: POST /webhook (HMAC Signature Verified)
    Bot-->>Meta: 200 OK (Instant Acknowledgment)
    Bot->>Bot: Mark message as read
    Bot->>Flow: Process message & lookup user session
    alt Action is Menu / Form
        Flow->>Meta: POST /messages (Interactive Buttons / List)
    else Freeform Query & AI Enabled
        Flow->>AI: Generate contextual response
        AI-->>Flow: AI answer
        Flow->>Meta: POST /messages (Text answer)
    end
    Meta->>User: Renders interactive WhatsApp message
```

---

## 🚀 Quick Start

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/YOUR_USERNAME/whatsapp-chatbot-template.git
cd whatsapp-chatbot-template
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

| Variable | Description | Default |
| :--- | :--- | :--- |
| `PORT` | Server listening port | `3000` |
| `WHATSAPP_TOKEN` | Meta System User / Temporary Access Token | `""` |
| `WHATSAPP_PHONE_NUMBER_ID` | Phone number ID from Meta Developer App | `""` |
| `WHATSAPP_BUSINESS_ACCOUNT_ID` | Business Account ID from Meta | `""` |
| `WHATSAPP_WEBHOOK_VERIFY_TOKEN` | Secret verify token you define in Meta App | `whatsapp_chatbot_verify_token_secure_123` |
| `WHATSAPP_APP_SECRET` | App Secret from Meta for HMAC signature check | `""` |
| `AI_PROVIDER` | AI backend: `gemini`, `openai`, or `none` | `none` |
| `GEMINI_API_KEY` | Google Gemini API Key | `""` |
| `OPENAI_API_KEY` | OpenAI API Key | `""` |
| `ENABLE_SIMULATOR` | Enables local Web Simulator UI | `true` |

### 3. Run Locally

```bash
# Start in watch mode with tsx
npm run dev
```

Open **[http://localhost:3000/simulator](http://localhost:3000/simulator)** in your browser to start chatting with your bot immediately!

---

## 🖥️ Interactive Web Simulator

The built-in Simulator mirrors WhatsApp Web and lets you:
- Test button actions (`btn_services`, `btn_ai_chat`, `btn_feedback`).
- Open interactive list menus with categorized services.
- Test multi-step text input forms (e.g. name + feedback submission).
- Inspect outgoing Meta Graph API JSON payloads in real time.
- Toggle between Dark & Light themes.

---

## 🌐 Connecting to Live WhatsApp (Meta Developer Portal)

When you are ready to connect to a real WhatsApp number:

1. Go to [Meta for Developers](https://developers.facebook.com/) and create a **Business** App.
2. Add the **WhatsApp** product to your app.
3. In the WhatsApp > **API Setup** page:
   - Copy the **Temporary Access Token** (or create a permanent System User Token) into `WHATSAPP_TOKEN`.
   - Copy the **Phone Number ID** into `WHATSAPP_PHONE_NUMBER_ID`.
4. Start a local tunnel (e.g., [ngrok](https://ngrok.com/) or Cloudflare Tunnel):
   ```bash
   ngrok http 3000
   ```
5. In the Meta Dashboard under WhatsApp > **Configuration**:
   - **Callback URL**: `https://your-ngrok-domain.ngrok-free.app/webhook`
   - **Verify Token**: Must match `WHATSAPP_WEBHOOK_VERIFY_TOKEN` in your `.env`.
   - Click **Verify and Save**.
6. Under **Webhook Fields**, click **Manage** and subscribe to `messages`.

---

## 📂 Project Structure

```
whatsapp-chatbot-template/
├── .github/
│   └── workflows/
│       └── ci.yml                   # GitHub Actions automated CI
├── public/
│   ├── index.html                   # WhatsApp Web Simulator UI
│   ├── simulator.css                # Dark/Light theme styles
│   └── simulator.js                 # Real-time simulator client
├── src/
│   ├── config/
│   │   └── index.ts                 # Zod environment validation
│   ├── controllers/
│   │   ├── webhook.controller.ts    # Meta webhook verification & message handler
│   │   ├── simulator.controller.ts  # Simulator endpoints
│   │   └── health.controller.ts     # Health & readiness probes
│   ├── middleware/
│   │   ├── auth.middleware.ts       # HMAC-SHA256 signature verification
│   │   ├── error.middleware.ts      # Global exception handling
│   │   └── logger.middleware.ts     # HTTP request logging
│   ├── services/
│   │   ├── whatsapp.service.ts      # Meta Cloud API message client
│   │   ├── session.service.ts       # In-memory & Redis session store
│   │   ├── flow.service.ts          # Conversational state machine
│   │   └── ai.service.ts            # Gemini / OpenAI LLM integration
│   ├── types/
│   │   ├── whatsapp.types.ts        # Typed Meta Cloud API schemas
│   │   └── session.types.ts         # User session & flow types
│   ├── utils/
│   │   └── logger.ts                # Winston logging utility
│   ├── app.ts                       # Express application bootstrap
│   └── server.ts                    # Server listener & graceful shutdown
├── tests/
│   ├── webhook.test.ts              # Webhook integration tests
│   └── flow.test.ts                 # Flow & state machine tests
├── Dockerfile                       # Multi-stage container build
├── docker-compose.yml               # Container orchestration
├── package.json
└── tsconfig.json
```

---

## 🧪 Testing

```bash
# Run unit & integration tests
npm test

# Run TypeScript typecheck
npm run typecheck
```

---

## 🐳 Docker Deployment

```bash
# Build and run with Docker Compose
docker-compose up --build -d

# Check logs
docker-compose logs -f
```

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
