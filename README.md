<div align="center">
  <img src="assets/carouselfy-mockup.jpg" alt="Carouselfy UI Preview" width="100%" />

  # ✨ Carouselfy

  **Create stunning, professional PDF carousels for LinkedIn & Instagram in seconds.**

  [![CI](https://github.com/1himanshu1804442/carouselfy/actions/workflows/ci.yml/badge.svg)](https://github.com/1himanshu1804442/carouselfy/actions/workflows/ci.yml)
  [![React](https://img.shields.io/badge/Frontend-React%20Vite-61DAFB?logo=react&logoColor=black)](https://react.dev/)
  [![Spring Boot](https://img.shields.io/badge/Backend-Spring%20Boot%203.3-6DB33F?logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
  [![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
  [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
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

### 1. Configure Environment & Start PostgreSQL
Ensure you have a local PostgreSQL instance running, then copy [`.env.example`](.env.example) to `.env` and export your database credentials (never hardcode real passwords in `application.properties`):
```bash
export SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/postgres
export SPRING_DATASOURCE_USERNAME=postgres
export SPRING_DATASOURCE_PASSWORD=your_local_password
```

### 2. Boot the Backend (Spring Boot)
Open your terminal in the `backend` directory and run:
```bash
cd backend
mvn spring-boot:run
```
The API will start on `http://localhost:8080` and initialize the database schema. To enable the destructive `POST /api/test/reset` endpoint used by the Python E2E test suite, pass `-Dspring-boot.run.profiles=dev`.

### 3. Start the Frontend (React)
Open a new terminal in the `frontend` directory and run:
```bash
cd frontend
npm install
npm run dev
```
Navigate to `http://localhost:3000` to access the editor!

## 📜 License

This project is licensed under the [MIT License](LICENSE).

## 🤝 Contributing
Built using the **Firstmate Protocol** — a multi-agent orchestration workflow enforcing a test-first, rapid prototyping pipeline. Contributions, issues, and feature requests are welcome!

---
<div align="center">
  <i>Built with ❤️ for creators and professionals.</i>
</div>
