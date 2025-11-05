import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AppBar,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Grid,
  IconButton,
  Toolbar,
  Typography,
  CircularProgress,
  Alert,
} from '@mui/material';
import {
  Logout as LogoutIcon,
  Sync as SyncIcon,
  Receipt as ReceiptIcon,
} from '@mui/icons-material';
import { signOut, getCurrentUser } from '../services/auth';
import { subscribeToTransactions, Transaction } from '../services/firestore';
import { syncEmails } from '../services/cloudFunctions';
import { format, startOfMonth, endOfMonth } from 'date-fns';

export default function Dashboard() {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string>('');
  const [syncSuccess, setSyncSuccess] = useState<string>('');

  const user = getCurrentUser();
  const currentMonth = format(new Date(), 'MMMM yyyy');

  useEffect(() => {
    if (!user) return;

    const startDate = format(startOfMonth(new Date()), 'yyyy-MM-dd');
    const endDate = format(endOfMonth(new Date()), 'yyyy-MM-dd');

    const unsubscribe = subscribeToTransactions(
      user.uid,
      (data) => {
        setTransactions(data);
        setLoading(false);
      },
      { startDate, endDate }
    );

    return () => unsubscribe();
  }, [user]);

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const handleSync = async () => {
    try {
      setSyncing(true);
      setSyncError('');
      setSyncSuccess('');
      const result = await syncEmails();
      setSyncSuccess(
        `Successfully synced ${result.processedCount} new transaction${
          result.processedCount !== 1 ? 's' : ''
        }`
      );
    } catch (error) {
      setSyncError('Failed to sync emails. Please try again.');
      console.error('Sync error:', error);
    } finally {
      setSyncing(false);
    }
  };

  const totalSpending = transactions.reduce((sum, t) => sum + t.amount, 0);
  const categoryBreakdown = transactions.reduce((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + t.amount;
    return acc;
  }, {} as Record<string, number>);

  const topCategories = Object.entries(categoryBreakdown)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);

  return (
    <Box>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            💰 Family Finance Tracker
          </Typography>
          <Button
            color="inherit"
            startIcon={<SyncIcon />}
            onClick={handleSync}
            disabled={syncing}
          >
            {syncing ? 'Syncing...' : 'Sync'}
          </Button>
          <IconButton color="inherit" onClick={handleSignOut}>
            <LogoutIcon />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        {syncError && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setSyncError('')}>
            {syncError}
          </Alert>
        )}
        {syncSuccess && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSyncSuccess('')}>
            {syncSuccess}
          </Alert>
        )}

        <Typography variant="h4" gutterBottom>
          Welcome back, {user?.displayName?.split(' ')[0] || 'there'}!
        </Typography>

        {loading ? (
          <Box display="flex" justifyContent="center" py={8}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <Grid container spacing={3} sx={{ mb: 4 }}>
              <Grid item xs={12} sm={6} md={4}>
                <Card>
                  <CardContent>
                    <Typography color="text.secondary" gutterBottom>
                      {currentMonth} Spending
                    </Typography>
                    <Typography variant="h4">
                      ${totalSpending.toFixed(2)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {transactions.length} transaction{transactions.length !== 1 ? 's' : ''}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} sm={6} md={4}>
                <Card>
                  <CardContent>
                    <Typography color="text.secondary" gutterBottom>
                      Top Category
                    </Typography>
                    <Typography variant="h6">
                      {topCategories[0]?.[0] || 'N/A'}
                    </Typography>
                    <Typography variant="h5">
                      ${(topCategories[0]?.[1] || 0).toFixed(2)}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} sm={6} md={4}>
                <Card>
                  <CardContent>
                    <Typography color="text.secondary" gutterBottom>
                      Average Transaction
                    </Typography>
                    <Typography variant="h4">
                      ${transactions.length > 0 ? (totalSpending / transactions.length).toFixed(2) : '0.00'}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Top 5 Categories This Month
                </Typography>
                {topCategories.length > 0 ? (
                  topCategories.map(([category, amount]) => (
                    <Box
                      key={category}
                      display="flex"
                      justifyContent="space-between"
                      alignItems="center"
                      py={1}
                      borderBottom="1px solid #eee"
                    >
                      <Typography>{category}</Typography>
                      <Typography variant="h6" color="primary">
                        ${amount.toFixed(2)}
                      </Typography>
                    </Box>
                  ))
                ) : (
                  <Typography color="text.secondary">
                    No transactions yet this month
                  </Typography>
                )}
              </CardContent>
            </Card>

            <Button
              variant="contained"
              size="large"
              startIcon={<ReceiptIcon />}
              onClick={() => navigate('/transactions')}
              fullWidth
            >
              View All Transactions
            </Button>
          </>
        )}
      </Container>
    </Box>
  );
}
