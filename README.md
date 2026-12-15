# Full Stack Hello World Application

A full stack application with a **Python Flask backend** (with type hints) and **React + TypeScript frontend**.

## Project Structure

```
.
├── backend/
│   ├── app.py              # Flask application with type hints
│   └── requirements.txt     # Python dependencies
└── frontend/
    ├── public/
    │   └── index.html      # HTML entry point
    ├── src/
    │   ├── App.tsx         # Main React component (TypeScript)
    │   ├── App.css         # Component styles
    │   ├── index.tsx       # React entry point (TypeScript)
    │   └── index.css       # Global styles
    ├── tsconfig.json       # TypeScript configuration
    ├── tsconfig.node.json  # TypeScript Node config
    ├── vite.env.d.ts       # TypeScript type definitions
    └── package.json        # Node dependencies
```

## Prerequisites

- Python 3.8+
- Node.js 14+
- npm or yarn

## Setup and Running

### Backend Setup

1. Navigate to the backend directory:

```bash
cd backend
```

2. Create a virtual environment (optional but recommended):

```bash
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:

```bash
pip install -r requirements.txt
```

4. Run the Flask server:

```bash
python app.py
```

The backend will start on `http://localhost:5000`

### Frontend Setup (TypeScript + React)

1. In a new terminal, navigate to the frontend directory:

```bash
cd frontend
```

2. Install dependencies:

```bash
npm install
```

3. Start the development server:

```bash
npm start
```

The frontend will open automatically at `http://localhost:3000`

## Technology Stack

### Backend

- **Python 3.8+** - Runtime
- **Flask 3.0.0** - Web framework
- **Flask-CORS 4.0.0** - Cross-origin requests
- **Type Hints** - Static type checking

### Frontend

- **React 18.2.0** - UI library
- **TypeScript 5.3.0** - Statically typed JavaScript
- **React Scripts 5.0.1** - Build configuration
- **Type-safe API interfaces** - Defined in App.tsx

## API Endpoints

- `GET /api/hello` - Returns `{"message": "Hello from Python Backend!"}`
- `GET /api/status` - Returns `{"status": "Backend is running"}`

## Features

✨ **TypeScript Features:**

- Full type safety in React components
- Typed API responses with interfaces
- Type hints in Python backend
- IDE autocomplete and error checking

✨ **Application Features:**

- CORS enabled for cross-origin requests
- Responsive UI with gradient background
- Error handling for failed API calls
- Smooth animations and hover effects

## Troubleshooting

**TypeScript errors in IDE:**

- Run `npm install` in the frontend directory to install type definitions
- Ensure TypeScript is installed: `npm install -D typescript`

**Frontend can't connect to backend:**

- Make sure the backend is running on port 5000
- Check that CORS is enabled in Flask
- Verify the proxy setting in `frontend/package.json`

**Port already in use:**

- Backend: Change port in `app.py` (line with `port=5000`)
- Frontend: Set `PORT=3001 npm start` to use a different port

## Development

The application uses:

- **TypeScript** for type safety throughout the React frontend
- **Python type hints** for the backend API
- **React Hooks** for state management
- **CSS** for styling without external dependencies

## License

MIT

## Assumptions

- If a listing does not have all the fields, it is invalid/incomplete and should not be shown to a user
-

## Notes

### Data Model

- ID: not unique per source so combine source and ID in someway to have unique identifier
- Address isn't normalized so can be any length
- City/State/Zip isn't normalized
- Backend should take care of data validation and send proper codes

### What to Build

- Users can set a minimum price
- Users can set a maximum price
- Users can set a minimum number of bedrooms
- Users can select a city
- Users can search against the description
- Users can do any combination of these things as well

- target budget can be set and with price and listedDate will be ranked by relevance (lesser than and most recent to at the target budget but less recent)

- Clear empty or error not incorrect data
- Handle invalid input

- Test Suite

## Open Questions

### If both streams have a property, is there one we trust more? If not, should we use the one that was posted the most recently? If I don't hear back from the recruiter, I am going to assume that the one that was posted the most recently is the source of truth. Potentially keep both descriptions. I am also assuming we want to de-dupe the data.
