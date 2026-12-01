# LostLink – Community Lost & Found Recovery Platform

LostLink is a full stack web application with a **React/Vite** frontend, a **Spring Boot** REST backend and **MySQL** persistence. Users can browse reports, register and log in, submit lost/found reports, upload images and request claims. Administrators moderate those claims.

## Tech Stack and Versions

| Layer | Technology |
|-------|------------|
| Backend | Java 17+, Spring Boot 4.2.0, Maven Wrapper 3.10.2 |
| Database | MySQL (default JDBC URL: `localhost:3306/lostlink`) |
| Frontend | React 19.3, Vite 8.4, Node.js `^20.19.0` or `>=22.12.0`, npm |

> **Note:** The auth token is a custom HMAC-SHA256 bearer token, not a standards-based JWT.

## Database Setup

Start MySQL, then create the database once (Hibernate creates/updates tables, not the database):

```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS lostlink CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

Set the backend configuration in the **same Windows CMD window** used to run Spring Boot. Replace the example values locally and never share or commit them:

```bat
set DB_URL=jdbc:mysql://localhost:3306/lostlink
set DB_USERNAME=root
set DB_PASSWORD=your_mysql_password
set APP_TOKEN_SECRET=replace_with_a_unique_random_value_at_least_32_bytes
set ADMIN_EMAIL=admin@lostlink.com
set ADMIN_PASSWORD=replace_with_a_strong_admin_password
set CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

- If MySQL has no password, use `set DB_PASSWORD=`.
- An admin account is created only when `ADMIN_PASSWORD` is set. There is no built-in demo password.
- `APP_TOKEN_SECRET` is required and must be at least 32 UTF-8 bytes.
- To keep variables across terminals, use `setx NAME "value"`. `setx` does not update the current CMD window, so open a new terminal afterwards.

## Running the Application (Windows CMD)

### Backend

From the project root:

```bat
cd /d "path\to\LostLink_Project\LostLink"
mvnw.cmd test
mvnw.cmd spring-boot:run
```

Leave that window running.

### Frontend

Open another CMD window:

```bat
cd /d "path\to\LostLink_Project\Frontend\lostlink-frontend"
copy .env.example .env
notepad .env
npm ci
npm run lint
npm run build
npm run dev
```

- Frontend: <http://localhost:5173>
- Backend API: <http://localhost:8080/api>

The `.env` file is ignored by Git. Add a restricted Google Maps browser key to `VITE_GOOGLE_MAPS_API_KEY` only if you want the map picker.

## Configuration and Integrations

| Environment variable | Used for |
|----------------------|----------|
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | MySQL connection |
| `APP_TOKEN_SECRET` | Required signing secret for login tokens |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Optional first administrator account |
| `CORS_ORIGINS` | Comma-separated allowed browser origins |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image upload |
| `GEMINI_API_KEY` | AI-assisted item comparison |
| `MAIL_USERNAME`, `MAIL_APP_PASSWORD` | Gmail SMTP claim notifications |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth provider configuration |
| `VITE_API_BASE_URL`, `VITE_GOOGLE_MAPS_API_KEY` | Frontend API URL and optional map |

Image upload, Gemini comparison, email notifications and the optional map picker each require their own credentials. The backend returns a clear "unavailable" response for integrations that are not configured.

> **Do not put backend secrets in the frontend `.env` file.**

## Main API Routes

| Method & path | Access |
|---------------|--------|
| `POST /api/auth/register`, `POST /api/auth/login` | Public |
| `GET /api/auth/me` | Signed in |
| `GET /api/items` and item browse/search routes | Public |
| `GET /api/items/mine` | Signed in |
| Item create/update/delete/status routes | Signed in; changes require owner or admin |
| `POST /api/claims`, `GET /api/claims/mine` | Signed in |
| Claim moderation routes | Admin |
| `POST /api/images/upload`, `POST /api/matches/suggest` | Signed in |

Send the token as:

```
Authorization: Bearer <token>
```

Public item responses do not include the report owner's email.
