<div align="center">

# ⚡ VOLTDOOM

### Predictive EV Battery Survival & Buyer Intelligence HUD

*When the grid goes dark, know what still runs.*

[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115%2B-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=07090C)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![LightGBM](https://img.shields.io/badge/LightGBM-R%C2%B2%200.9083-00FF66?style=for-the-badge)](https://lightgbm.readthedocs.io/)
[![Groq](https://img.shields.io/badge/Groq-AI%20Advisor-FFB800?style=for-the-badge)](https://groq.com/)

</div>

---

## 🚨 The Problem

Buying a pre-owned Electric Vehicle (EV) comes with a blind spot that traditional odometers cannot expose: **battery pack degradation**.

- **Brochure Range ≠ Real-World Range:** Manufacturer OEM claims decay unevenly depending on climate, DC fast-charging habits, cycle count, and BMS servicing.
- **The 70% End-of-Life (EoL) Cliff:** Once a traction battery drops below **70% State of Health (SoH)**, usable range collapses and replacement costs can rival the vehicle's resale price.
- **Information Asymmetry:** Used EV buyers lack an instant, data-backed diagnostic tool that translates raw operating telemetry into a clear **BUY / NEGOTIATE / AVOID** verdict and inspection checklist.

**VoltDoom** solves this by combining a tuned **LightGBM survival regression model**, **physics-grounded range & RUL estimation**, **Groq-powered diagnostic reasoning**, and a **Doomsday Tactical HUD** with synthesized Web Audio telemetry and one-click PDF inspection certificates.

---

## ✨ Key Capabilities

| Module | Capability | Implementation |
| :--- | :--- | :--- |
| **ML Survival Engine** | Predicts battery **State of Health (SoH %)** from 8 core features + one-hot vehicle archetype | Tuned `LGBMRegressor` (`ev_soh_model.pkl`, `R² = 0.9083`, `MAE = 1.4716`) |
| **Range & RUL Telemetry** | Computes real-world range vs. claimed OEM range and Remaining Useful Life above the **70% EoL** floor | Deterministic range scaling + 8-year / 160,000 km EoL horizon |
| **Dynamic Risk Verdict** | Classifies packs into `BUY`, `NEGOTIATE`, `AVOID / CRITICAL`, or `AVOID / DOOMSDAY CLIFF` | Threshold engine (`≥85%`, `75–84.9%`, `70–74.9%`, `<70%`) |
| **AI Diagnostic Brief** | Generates a 6-section buyer negotiation, charging, and OBD-II inspection brief | Groq Chat Completions (`openai/gpt-oss-120b`) |
| **Doomsday Tactical HUD** | MK-IV repulsor boot loader, radar landing view, radial SoH gauge, and range comparison bars | React 18, Vite 5, Tailwind CSS, Lucide Icons |
| **Zero-Asset Web Audio SFX** | Synthesized repulsor charge/fire blast, D-Phrygian bunker ambience, relay clicks, and risk-adaptive chimes | Native `AudioContext` in `frontend/src/soundEngine.js` with Mute/Unmute toggle |
| **Inspection Certificate** | Exports a printable `VoltDoom-Battery-Inspection-Certificate.pdf` with all inputs, metrics, and AI brief | Client-side PDF generation via `jspdf` |

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    subgraph Client ["Frontend — React + Vite Tactical HUD"]
        Boot["MK-IV Boot & Web Audio Engine\n(soundEngine.js)"]
        Form["Telemetry Input Form\n(8 Features + Claimed Range)"]
        HUD["Survival Gauge, Range Bar & RUL\n+ Risk Verdict Badge"]
        Brief["6-Section AI Brief Cards"]
        PDF["jsPDF Inspection Certificate\n(.pdf Export)"]
    end

    subgraph API ["Backend — FastAPI (backend/main.py)"]
        Meta["GET /api/metadata\n& /api/health"]
        Predict["POST /api/predict\nPydantic Validation + Feature Alignment"]
        Suggest["POST /api/suggest\nPrompt Builder + Markdown Parser"]
    end

    subgraph Intelligence ["ML & LLM Core"]
        LGBM["LightGBM Model Bundle\n(ev_soh_model.pkl)"]
        Groq["Groq API\n(openai/gpt-oss-120b)"]
    end

    Boot --> Form
    Form -->|"POST /api/predict"| Predict
    Meta -->|"Vehicle Archetypes"| Form
    Predict --> LGBM
    LGBM -->|"SoH %, Range, RUL, Verdict"| HUD
    HUD -->|"POST /api/suggest"| Suggest
    Suggest --> LGBM
    Suggest --> Groq
    Groq -->|"Structured 6-Heading Brief"| Brief
    HUD --> PDF
    Brief --> PDF
```

---

## 🧠 ML Model & Benchmark Performance

Trained in [`EV_MODEL.ipynb`](./EV_MODEL.ipynb) on **50,000** EV battery health records (**32,037** complete samples after filtering missing values across features and targets).

### Model Comparison (`state_of_health_pct`)

| Model | R² Score | MAE | RMSE | Notes |
| :--- | :---: | :---: | :---: | :--- |
| Random Forest (`n_estimators=100`) | `0.8955` | `1.5564` | `2.3031` | Baseline ensemble |
| XGBoost (`n_estimators=200`, `max_depth=5`) | `0.8858` | `1.6373` | `2.4071` | Baseline boosting |
| LightGBM (`n_estimators=200`) | `0.8979` | `1.5558` | `2.2756` | Strongest baseline |
| **Tuned LightGBM (`RandomizedSearchCV`)** | **`0.9083`** | **`1.4716`** | — | **Deployed in `ev_soh_model.pkl`** |

### Input Feature Schema

All inference requests align inputs via `pd.get_dummies` and `reindex(columns=model_columns, fill_value=0)` to match the exact training feature order:

- `vehicle_model` — Archetype category (`Compact-E1`, `Crossover-X2`, `Hatch-E3`, `Pickup-E7`, `SUV-E5`, `Sedan-E1`, `Sport-E9`, `Van-E4`)
- `pack_capacity_kwh` — Usable battery pack capacity (`kWh`)
- `battery_age_days` — Age in days (converted from `YR` / `DAY` toggle in the HUD)
- `cycle_count` — Total equivalent charge cycles
- `avg_daily_distance_km` — Typical daily driving distance (`km`)
- `fast_charge_ratio` — DC fast-charging share (`0.0` to `1.0`)
- `avg_ambient_temp_c` — Average operating ambient temperature (`°C`)
- `service_count` — Scheduled BMS & battery health checkups
- `claimed_range_km` — OEM claimed full-charge range used for real-world range comparison (`km`)

### Risk & Buyer Verdict Thresholds

| Predicted SoH | Risk Level | Buyer Verdict | HUD Status |
| :--- | :--- | :--- | :--- |
| **≥ 85.0%** | `Low` | `BUY` | `NOMINAL CELL INTEGRITY` |
| **75.0% – 84.9%** | `Moderate` | `NEGOTIATE` | `MODERATE CAPACITY FADE` |
| **70.0% – 74.9%** | `High` | `AVOID / CRITICAL` | `APPROACHING 70% EOL CLIFF` |
| **< 70.0%** | `High` | `AVOID / DOOMSDAY CLIFF` | `BELOW 70% END-OF-LIFE THRESHOLD` |

---

## 📁 Project Structure

```text
VoltDoom/
├── backend/
│   ├── main.py                  # FastAPI server (/api/health, /api/metadata, /api/predict, /api/suggest)
│   └── requirements.txt         # Backend Python dependencies
├── frontend/
│   ├── src/
│   │   ├── App.jsx              # BootLoader, Landing HUD, TelemetryForm, ResultHud, jsPDF generator
│   │   ├── main.jsx             # React entry point
│   │   ├── soundEngine.js       # Web Audio API synthesizer (repulsor, ambience, clicks, risk chimes)
│   │   └── styles.css           # Doomsday HUD theme, animations, hazard accents
│   ├── index.html               # Fonts (Chakra Petch, Inter, JetBrains Mono) & metadata
│   ├── package.json             # Frontend dependencies & Vite scripts
│   ├── vite.config.js           # Vite dev server with /api proxy -> 127.0.0.1:8000
│   ├── tailwind.config.js
│   └── postcss.config.js
├── EV_MODEL.ipynb               # Exploratory analysis, model benchmarking, hyperparameter tuning
├── ev_battery_suggession.py     # Standalone LightGBM + Groq CLI diagnostic prototype
├── ev_soh_model.pkl             # Serialized tuned LightGBM model + feature columns
├── corrected.pkl                # Auxiliary serialized model artifact
├── requirements.txt             # Root pinned Python environment
└── .gitignore
```

---

## 🚀 Quickstart Guide

### Prerequisites

- **Python** 3.10+
- **Node.js** 18+ and **npm**
- A **Groq API Key** (required for `POST /api/suggest`; `POST /api/predict` runs offline using `ev_soh_model.pkl`)

### 1. Clone the Repository

```bash
git clone https://github.com/soumo2006/VoltDoom.git
cd VoltDoom
```

### 2. Configure Environment Variables

Create a `.env` file in the repository root:

```env
GROQ_API_KEY=your_groq_api_key_here
```

### 3. Start the FastAPI Backend

```bash
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r backend/requirements.txt
uvicorn backend.main:app --reload --port 8000
```

Verify the API is online at `http://127.0.0.1:8000/api/health` (interactive Swagger docs at `http://127.0.0.1:8000/docs`).

### 4. Start the React + Vite Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser. Vite automatically proxies all `/api/*` requests to `http://127.0.0.1:8000`.

### Optional: Run the Standalone CLI Diagnostic Script

```bash
python ev_battery_suggession.py
```

---

## 📡 API Reference

### `GET /api/health`
Returns backend status, model readiness, feature count, supported `vehicle_models`, and whether `GROQ_API_KEY` is configured.

### `GET /api/metadata`
Returns `vehicle_models`, exact `model_columns`, and `eol_threshold` (`70.0`).

### `POST /api/predict`
Runs the LightGBM model and deterministic range/RUL calculations.

<details>
<summary>Example Request & Response</summary>

**Request**
```json
{
  "vehicle_model": "Sedan-E1",
  "pack_capacity_kwh": 64,
  "claimed_range_km": 420,
  "battery_age_days": 876,
  "cycle_count": 480,
  "avg_daily_distance_km": 42,
  "fast_charge_ratio": 0.25,
  "avg_ambient_temp_c": 28,
  "service_count": 2
}
```

**Response**
```json
{
  "predicted_soh": 93.7,
  "risk_level": "Low",
  "verdict": "BUY",
  "verdict_detail": "NOMINAL CELL INTEGRITY",
  "is_below_eol": false,
  "eol_threshold": 70.0,
  "usable_health_left": 23.7,
  "real_world_range": 394,
  "claimed_range": 420,
  "range_loss_km": 26,
  "range_retention_pct": 93.8,
  "remaining_years": 6.3,
  "remaining_km": 126400
}
```

</details>

### `POST /api/suggest`
Accepts the same telemetry payload, runs `predict_ev_metrics`, queries Groq (`openai/gpt-oss-120b`), and returns `metrics`, `ai_report` (Markdown), and parsed `sections` for the 6 diagnostic brief cards.

---

## 🛠️ Tech Stack

- **Machine Learning:** LightGBM, scikit-learn, Pandas, Joblib
- **Backend:** FastAPI, Uvicorn, Pydantic v2, python-dotenv, Groq Python SDK
- **Frontend:** React 18, Vite 5, Tailwind CSS, Lucide React, jsPDF
- **Audio:** Native Browser Web Audio API (`AudioContext`, oscillators, biquad filters, noise buffers)

---

## ⚠️ Disclaimer

VoltDoom provides machine-learning estimates and AI-generated buyer guidance for informational purposes only. Predictions are not a substitute for an authorized physical EV battery diagnostic scan, OBD-II cell-balance check, or OEM warranty verification.

---

<div align="center">

Built for rapid EV intelligence — **VOLTDOOM // SECTOR 07**

</div>
