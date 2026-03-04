# 📸 NIKON PRO SIMULATOR ACADEMY

![Nikon Pro Academy Banner](https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&q=80&w=1200&h=400)

**NIKON PRO SIMULATOR ACADEMY** è una piattaforma di formazione immersiva progettata per aspiranti fotografi e professionisti che desiderano padroneggiare l'ecosistema Nikon. Attraverso una simulazione fisica accurata e l'integrazione con l'Intelligenza Artificiale (Gemini API), gli utenti possono sperimentare impostazioni complesse in un ambiente controllato e ricevere feedback istantanei da un "esperto virtuale".

---

## 🚀 Caratteristiche Principali

- **Simulatore Ottico Realistico:** Controllo granulare di Apertura (f/), Tempi di Esposizione (Shutter Speed) e ISO con anteprima visiva in tempo reale.
- **AI Expert Coach:** Integrazione con **Google Gemini API** per fornire analisi critiche degli scatti, suggerimenti tecnici e consigli creativi basati sulle impostazioni scelte.
- **Interfaccia Pro-Grade:** Design ispirato ai menu e all'estetica delle ammiraglie Nikon (serie Z), ottimizzato per la massima leggibilità e precisione.
- **Feedback Dinamico:** Visualizzazione immediata dell'esposizione e degli effetti ottici (profondità di campo, motion blur, rumore digitale).
- **Esperienza Immersiva:** Landing page dedicata con animazioni fluide e design "dark luxury".

---

## 🛠️ Tech Stack

- **Frontend:** React 18 + TypeScript
- **Build Tool:** Vite
- **Styling:** Tailwind CSS
- **Animazioni:** Framer Motion
- **Icone:** Lucide React
- **AI Engine:** Google Gemini API (@google/genai)

---

## 🏁 Inizio Rapido

### Prerequisiti

- Node.js (versione 18 o superiore)
- Una chiave API di Google AI Studio (Gemini)

### Installazione

1. **Clona il repository:**
   ```bash
   git clone https://github.com/tuo-username/nikon-pro-simulator-academy.git
   cd nikon-pro-simulator-academy
   ```

2. **Installa le dipendenze:**
   ```bash
   npm install
   ```

3. **Configura le variabili d'ambiente:**
   Crea un file `.env` nella root del progetto e aggiungi la tua chiave API:
   ```env
   VITE_GEMINI_API_KEY=la_tua_chiave_qui
   ```

4. **Avvia il server di sviluppo:**
   ```bash
   npm run dev
   ```

---

## 🌐 Distribuzione su Vercel

Il progetto è ottimizzato per essere distribuito su **Vercel** con un solo click:

1. Collega il tuo repository GitHub a Vercel.
2. Nelle impostazioni del progetto, aggiungi la variabile d'ambiente `GEMINI_API_KEY`.
3. Clicca su **Deploy**.

---

## 📖 Note sull'utilizzo

Questo simulatore è uno strumento educativo. Sebbene i calcoli dell'esposizione siano basati su principi fisici reali, i risultati visivi sono simulazioni digitali volte a illustrare i concetti di base della fotografia.

---

## 📄 Licenza

Distribuito sotto licenza MIT. Vedi `LICENSE` per maggiori informazioni.

---

*Sviluppato con passione per la community Nikon.*
