# StayFlow

StayFlow is a booking and management platform for a small guesthouse. I built it for my bachelor's thesis in Systems Engineering at Politehnica University of Timișoara (2026).

The idea came from home: my family's guesthouse, Maramureș Belvedere, still kept its bookings on paper. With StayFlow, guests see which rooms are free, book with extras and pay online. The admin manages bookings, rooms, prices and reviews in one place. Four of the features use AI.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![AWS](https://img.shields.io/badge/AWS-Amplify%20%7C%20EB%20%7C%20RDS%20%7C%20S3-FF9900?logo=amazonaws&logoColor=white)

## Screenshots

Taken from a local run, with demo data.

|                           Home page                           |                           Booking with extras                           |
| :-----------------------------------------------------------: | :---------------------------------------------------------------------: |
|                  ![Home page](docs/home.jpg)                  |    ![Booking page with calendar, extras and total](docs/booking.png)    |
|                   **Availability calendar**                   |                           **Admin dashboard**                           |
| ![Availability calendar for each room](docs/availability.png) | ![Admin dashboard with revenue and recent bookings](docs/dashboard.png) |

## Features

### For guests

- Availability calendar for every room
- Booking with extras (breakfast, dinner, extra bed, hot tub); the total updates with every choice
- Payment by card through Stripe, in full or with a 30% advance, or by bank transfer
- Account with email and password or with Google, where guests see and cancel their own bookings
- Chatbot for questions about the guesthouse and about booking
- Website and emails in Romanian and English

### For the admin

- Dashboard with revenue, active rooms, confirmed and pending bookings
- Bookings: confirm or cancel them, add one by hand, block rooms for a period
- Rooms: turn a room on or off, change its price, upload photos
- Reviews: approve, hide or delete them
- Check-in form filled in from a scanned ID, with PDF export
- Settings: prices of the extras and the texts on the website

## AI features

| Feature         | Provider      | What it does                                                                                       |
| --------------- | ------------- | -------------------------------------------------------------------------------------------------- |
| Guest chatbot   | Azure OpenAI  | Answers questions about the guesthouse and about booking                                           |
| Smart Pricing   | Azure OpenAI  | Suggests a price change from the occupancy of the next 14 days; the admin decides if it is applied |
| Review analysis | Azure OpenAI  | Sums up what guests liked and what should be improved                                              |
| ID scanning     | Google Gemini | Reads the data from a photo of an ID card or passport                                              |

## Emails and scheduled jobs

There are 16 email templates: 11 for guests, in Romanian and English, and 5 for the admin, in Romanian. Most emails are sent right after an action, for example a new booking. Four jobs run every day with node-cron:

| Time  | Job                                                                    |
| ----- | ---------------------------------------------------------------------- |
| 01:00 | Marks past stays as finished                                           |
| 09:00 | Cancels bank transfer bookings that are still unconfirmed after 3 days |
| 10:00 | Reminds guests who arrive the next day                                 |
| 12:00 | Asks for a review from guests who leave that day                       |

## Tech stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui
- **Backend:** Node.js and Express (JavaScript), PostgreSQL
- **Login:** bcrypt, JWT, Google Sign-In
- **AI:** Azure OpenAI, Google Gemini
- **Payments:** Stripe, with a webhook that confirms the booking
- **Emails:** Nodemailer, node-cron
- **Cloud:** AWS Amplify, Elastic Beanstalk, RDS, S3
- **CI:** GitHub Actions runs a SonarCloud scan on every push

## Architecture

The React app talks to the Express backend through a REST API. The backend checks the login, holds the booking rules and calls Azure OpenAI, Gemini and Stripe. A booking is checked and saved in one transaction, so two guests cannot book the same room at the same moment. PostgreSQL stores users, rooms, bookings and reviews. Amazon S3 stores the photos.

## Run it locally

You need Node.js 20.19 or newer and an empty PostgreSQL database.

### 1. Get the code

```bash
git clone https://github.com/Valentin222259/Licenta.git
cd Licenta
```

### 2. Backend

Create a file named `.env` in the `backend` folder:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/stayflow
JWT_SECRET=a_long_random_text
ADMIN_PASSWORD=password_for_the_admin_account
```

Then run:

```bash
cd backend
npm install
npm run db:setup
npm run seed
npm run dev
```

`db:setup` creates the tables. `seed` adds the rooms and the admin account, and it deletes any existing bookings and accounts, so run it only once. The backend starts on `http://localhost:3001`.

### 3. Frontend

In a second terminal, from the `Licenta` folder:

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. The admin panel is at `/admin/login`, with the email `admin@belvedere.ro` and the password from `ADMIN_PASSWORD`.

### 4. Optional keys

The app starts without these. Each group turns on one feature:

| Feature                                 | Variables in `backend/.env`                                                                    |
| --------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Chatbot, Smart Pricing, review analysis | `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_KEY`, `AZURE_OPENAI_DEPLOYMENT`, `AZURE_OPENAI_VERSION` |
| ID scanning                             | `GEMINI_API_KEY`                                                                               |
| Card payments                           | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`                                                   |
| Photo upload                            | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `S3_BUCKET_NAME`                   |
| Emails, from a Gmail account            | `EMAIL_USER`, `EMAIL_PASS`, `ADMIN_EMAIL`                                                      |
| Google login                            | `GOOGLE_CLIENT_ID`, and `VITE_GOOGLE_CLIENT_ID` in a `.env` file in the `Licenta` folder       |

Without the Azure keys, the chatbot, Smart Pricing and the review analysis show sample answers.

## Deployment

The app ran on AWS: the frontend on Amplify, the backend on Elastic Beanstalk with HTTPS, the database on RDS and the photos on S3. I shut it down after the thesis to stop the costs, so there is no live demo now.

To deploy it again, also set `FRONTEND_URL` and `DB_SSL=true` in the backend and `VITE_API_URL` in the frontend.
