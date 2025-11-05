import { useState } from 'react';
import {
  Box,
  Button,
  Container,
  Paper,
  Typography,
  Alert,
} from '@mui/material';
import GoogleIcon from '@mui/icons-material/Google';
import { signInWithGoogle } from '../services/auth';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleGoogleSignIn = async () => {
    try {
      setError('');
      setLoading(true);
      await signInWithGoogle();
      navigate('/');
    } catch (err) {
      setError('Failed to sign in with Google. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm">
      <Box
        display="flex"
        flexDirection="column"
        justifyContent="center"
        minHeight="100vh"
        py={4}
      >
        <Paper elevation={3} sx={{ p: 4 }}>
          <Box textAlign="center" mb={4}>
            <Typography variant="h3" component="h1" gutterBottom>
              💰
            </Typography>
            <Typography variant="h4" component="h1" gutterBottom>
              Family Finance Tracker
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Track and categorize your credit card transactions automatically
            </Typography>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          <Button
            variant="contained"
            size="large"
            fullWidth
            startIcon={<GoogleIcon />}
            onClick={handleGoogleSignIn}
            disabled={loading}
            sx={{ py: 1.5 }}
          >
            {loading ? 'Signing in...' : 'Sign in with Google'}
          </Button>

          <Box mt={4}>
            <Typography variant="body2" color="text.secondary" paragraph>
              <strong>What this app does:</strong>
            </Typography>
            <Typography variant="body2" color="text.secondary" component="div">
              • Automatically fetches credit card transaction emails from Gmail
              <br />
              • AI-powered categorization of transactions
              <br />
              • Manual editing and custom categories
              <br />
              • Analytics and spending insights
              <br />• Accessible from any device
            </Typography>
          </Box>

          <Box mt={3}>
            <Typography variant="caption" color="text.secondary" display="block">
              By signing in, you grant access to read your Gmail transaction
              emails. We only read emails related to credit card transactions.
            </Typography>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
}
