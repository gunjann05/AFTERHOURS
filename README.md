# AFTERHOURS 👟
### THE SNEAKER CULTURE. AFTER DARK.

A modern, responsive, full-stack sneaker e-commerce application built using **React, TypeScript, FastAPI, and PostgreSQL**.

AFTERHOURS brings together a sneaker shopping experience with secure authentication, product discovery, cart management, wishlist functionality, order processing, and a simulated payment workflow.

## Tech Stack

**Frontend**
- React.js
- TypeScript
- Vite
- Tailwind CSS
- Axios

**Backend**
- Python
- FastAPI
- SQLAlchemy
- Pydantic
- JWT Authentication
- Alembic

**Database**
- PostgreSQL

**Development Tools**
- Git & GitHub
- VS Code
- Swagger UI
- Pytest

## Features

### User Authentication
- User registration and login
- JWT-based authentication
- Protected application routes
- User profile management

### Product Catalog
- Sneaker product listings
- Product detail pages
- Search and category filtering
- Men, Women, and Unisex collections
- Pagination

### Shopping Experience
- Add products to cart
- Update cart quantities
- Remove products from cart
- Wishlist management
- Responsive shopping interface

### Checkout and Orders
- Address management
- Checkout workflow
- Order creation
- Order history
- Order details
- Mock payment processing

### Backend Security
- Protected API endpoints
- User-specific order access
- Role-based access controls
- Input validation
- Automated API tests

## Application Architecture

```text
AFTERHOURS
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── pages/
│   │   └── assets/
│   └── package.json
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── schemas/
│   │   └── services/
│   ├── alembic/
│   ├── tests/
│   └── requirements.txt
│
└── README.md
```

## Getting Started

### Prerequisites

- Python
- Node.js and npm
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/gunjann05/AFTERHOURS.git
cd AFTERHOURS
```

### 2. Backend Setup

Open a terminal inside the backend directory.

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment.

**Windows PowerShell:**

```powershell
.\.venv\Scripts\Activate.ps1
```

**macOS / Linux:**

```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Copy `.env.example` to `.env` and configure your local PostgreSQL database connection and application secret.

Run database migrations after configuring the database:

```bash
alembic upgrade head
```

Start the backend:

```bash
python -m uvicorn app.main:app --reload --port 8002
```

Backend API:

`http://127.0.0.1:8002`

Swagger API documentation:

`http://127.0.0.1:8002/docs`

### 3. Frontend Setup

Open another terminal.

```bash
cd frontend
npm install
```

Configure the frontend API base URL for the local backend according to the application's Axios configuration.

Start the frontend:

```bash
npm run dev -- --port 5174
```

Frontend URL:

`http://localhost:5174`

## API Overview

The backend exposes RESTful APIs for:

- Authentication
- Products
- Categories and brands
- Shopping cart
- Wishlist
- User addresses
- Orders
- Mock payments
- Administrative operations

Interactive API documentation is available through FastAPI Swagger UI at `/docs`.

## Testing

The project includes backend tests using Pytest.

From the backend directory:

```bash
python -m pytest
```

Build the frontend for production:

```bash
cd frontend
npm run build
```

## Screenshots

Screenshots of the homepage, product catalog, product details, cart, checkout, and order management will be added.

## Deployment

Cloud deployment is planned. Live frontend and backend links will be added once deployment is complete.

## Project Status

Core full-stack shopping functionality has been implemented and tested locally.

Further work includes deployment, production configuration, and final documentation improvements.

## Author

**Gunjan Rawat**

GitHub: https://github.com/gunjann05

## Disclaimer

AFTERHOURS is a portfolio and educational project. The payment functionality currently uses a mock payment workflow and does not process real financial transactions.
