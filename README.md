<div align="center">
  <img src="C:/Users/hy180/.gemini/antigravity-cli/brain/9d295eb6-91ed-449d-acfe-9d45b1a06b7f/carouselfy_mockup_1783059007068.jpg" alt="Carouselfy UI Preview" width="100%" />

  # ✨ Carouselfy

  **Create stunning, professional PDF carousels for LinkedIn & Instagram in seconds.**

  [![React](https://img.shields.io/badge/Frontend-React%20Vite-61DAFB?logo=react&logoColor=black)](#)
  [![Spring Boot](https://img.shields.io/badge/Backend-Spring%20Boot-6DB33F?logo=springboot&logoColor=white)](#)
  [![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-4169E1?logo=postgresql&logoColor=white)](#)
  [![License](https://img.shields.io/badge/License-MIT-blue.svg)](#)
</div>

---

## 🚀 Overview

**Carouselfy** is a full-stack micro-SaaS application designed to solve one specific problem: generating beautiful, perfectly-sized PDF carousels for social media platforms like LinkedIn and Instagram, without the hassle of manual design software. 

Featuring a premium dark-mode glassmorphism UI, a real-time slide editor, and a zero-cost ChatGPT Auto-Importer, you can go from an idea to a highly engaging downloaded PDF carousel in under 30 seconds.

## ✨ Key Features

- **🎨 Premium Glassmorphism UI:** A sleek, modern interface built with vanilla CSS variables, dynamic gradients, and zero scroll-bounce rendering.
- **🎨 Design Presets & Brand Identity:** One-click presets (Apple, Stripe, Notion, Netflix, OpenAI) to instantly restyle colors and typography.
- **📄 Content Templates:** Jumpstart your posts with 9 distinct blueprints (Startup Launch, Case Study, Hiring, Educational, and more).
- **☁️ Cloud Autosave:** Type with confidence. React debouncing combined with a PostgreSQL backend ensures you never lose your work.
- **📱 True Mobile Preview:** Instantly preview how your typography wraps on smaller screens using a dynamic, CSS-driven mobile viewport frame.
- **🤖 Zero-Cost ChatGPT Auto-Import:** Copy our engineered prompt, paste it into ChatGPT, and paste the resulting JSON array back into Carouselfy to instantly auto-generate all your slides—no expensive AI API keys required.
- **📄 High-Quality PDF Export:** Powered by a robust Java Spring Boot backend using OpenPDF to construct pixel-perfect documents ready for LinkedIn.
- **🧪 Enterprise-Grade Reliability:** Covered by an automated suite of end-to-end Python tests guaranteeing a bulletproof API.

## 🛠️ Tech Stack

### Frontend
* **Framework:** React 18 (Vite)
* **Styling:** Vanilla CSS (CSS Variables, Flexbox, CSS Grid)
* **API Client:** Axios
* **Icons:** Lucide React

### Backend
* **Framework:** Java Spring Boot 3.3
* **Database:** PostgreSQL (with Spring Data JPA)
* **PDF Engine:** OpenPDF / iText
* **Connection Pooling:** HikariCP

## 💻 Quick Start

### 1. Start the Database
Ensure you have a local PostgreSQL instance running. Update the password in `backend/src/main/resources/application.properties` to match your local setup.

### 2. Boot the Backend (Spring Boot)
Open your terminal in the `backend` directory and run:
```bash
cd backend
mvn spring-boot:run
```
The API will start on `http://localhost:8080` and auto-initialize the database schema.

### 3. Start the Frontend (React)
Open a new terminal in the `frontend` directory and run:
```bash
cd frontend
npm install
npm run dev
```
Navigate to `http://localhost:3000` to access the editor!

## 🤝 Contributing
Built using the **Firstmate Protocol** — a multi-agent orchestration workflow enforcing a test-first, rapid prototyping pipeline. Contributions, issues, and feature requests are welcome!

---
<div align="center">
  <i>Built with ❤️ for creators and professionals.</i>
</div>
