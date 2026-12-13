import React, { useState, useEffect } from 'react';
import './App.css';

interface ApiMessage {
  message: string;
}

interface ApiStatus {
  status: string;
}

function App(): React.ReactElement {
  const [message, setMessage] = useState<string>('Loading...');
  const [status, setStatus] = useState<string>('Loading...');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async (): Promise<void> => {
      try {
        const helloResponse = await fetch('/api/hello');
        const helloData: ApiMessage = await helloResponse.json();
        setMessage(helloData.message);

        const statusResponse = await fetch('/api/status');
        const statusData: ApiStatus = await statusResponse.json();
        setStatus(statusData.status);
      } catch (err) {
        setError('Failed to fetch from backend');
        console.error('Error:', err);
      }
    };

    fetchData();
  }, []);

  return (
    <div className="App">
      <header className="App-header">
        <h1>Hello World Full Stack App</h1>
        <div className="content">
          <div className="card">
            <h2>Message from Backend</h2>
            <p>{error ? error : message}</p>
          </div>
          <div className="card">
            <h2>Backend Status</h2>
            <p>{error ? error : status}</p>
          </div>
        </div>
      </header>
    </div>
  );
}

export default App;
