import { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { User } from 'firebase/auth';
import { subscribeToAuthState } from './services/auth';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import TransactionList from './pages/TransactionList';
import { Box, CircularProgress } from '@mui/material';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState((user) => {
      setUser(user);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <Login />}
      />
      <Route
        path="/"
        element={user ? <Dashboard /> : <Navigate to="/login" replace />}
      />
      <Route
        path="/transactions"
        element={user ? <TransactionList /> : <Navigate to="/login" replace />}
      />
    </Routes>
  );
}

export default App;
