import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AppBar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Toolbar,
  Typography,
  CircularProgress,
  TextField,
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  Edit as EditIcon,
} from '@mui/icons-material';
import { getCurrentUser } from '../services/auth';
import {
  subscribeToTransactions,
  subscribeToCategories,
  updateTransactionCategory,
  Transaction,
  Category,
} from '../services/firestore';
import { format, parseISO } from 'date-fns';

export default function TransactionList() {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedSubcategory, setSelectedSubcategory] = useState('');
  const [filterCategory, setFilterCategory] = useState('');

  const user = getCurrentUser();

  useEffect(() => {
    if (!user) return;

    const unsubscribeTransactions = subscribeToTransactions(
      user.uid,
      (data) => {
        setTransactions(data);
        setLoading(false);
      },
      filterCategory ? { category: filterCategory } : undefined
    );

    const unsubscribeCategories = subscribeToCategories(user.uid, (data) => {
      setCategories(data);
    });

    return () => {
      unsubscribeTransactions();
      unsubscribeCategories();
    };
  }, [user, filterCategory]);

  const handleEditClick = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    setSelectedCategory(transaction.category);
    setSelectedSubcategory(transaction.subcategory || '');
  };

  const handleSaveEdit = async () => {
    if (!editingTransaction || !selectedCategory) return;

    try {
      await updateTransactionCategory(
        editingTransaction.id,
        selectedCategory,
        selectedSubcategory || undefined
      );
      setEditingTransaction(null);
      setSelectedCategory('');
      setSelectedSubcategory('');
    } catch (error) {
      console.error('Error updating transaction:', error);
      alert('Failed to update transaction');
    }
  };

  const handleCloseDialog = () => {
    setEditingTransaction(null);
    setSelectedCategory('');
    setSelectedSubcategory('');
  };

  const getCategoryColor = (categoryName: string) => {
    const category = categories.find((c) => c.name === categoryName);
    return category?.color || '#9E9E9E';
  };

  const getCategoryIcon = (categoryName: string) => {
    const category = categories.find((c) => c.name === categoryName);
    return category?.icon || '📋';
  };

  return (
    <Box>
      <AppBar position="static">
        <Toolbar>
          <IconButton
            edge="start"
            color="inherit"
            onClick={() => navigate('/')}
            sx={{ mr: 2 }}
          >
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            All Transactions
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Box mb={3}>
          <FormControl fullWidth>
            <InputLabel>Filter by Category</InputLabel>
            <Select
              value={filterCategory}
              label="Filter by Category"
              onChange={(e) => setFilterCategory(e.target.value)}
            >
              <MenuItem value="">All Categories</MenuItem>
              {categories.map((category) => (
                <MenuItem key={category.id} value={category.name}>
                  {category.icon} {category.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        {loading ? (
          <Box display="flex" justifyContent="center" py={8}>
            <CircularProgress />
          </Box>
        ) : transactions.length === 0 ? (
          <Card>
            <CardContent>
              <Typography variant="h6" align="center" color="text.secondary">
                No transactions found
              </Typography>
              <Typography align="center" color="text.secondary" sx={{ mt: 2 }}>
                Click the "Sync" button in the dashboard to fetch your latest
                transactions from Gmail.
              </Typography>
            </CardContent>
          </Card>
        ) : (
          <>
            {transactions.map((transaction) => (
              <Card key={transaction.id} sx={{ mb: 2 }}>
                <CardContent>
                  <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                    <Box flex={1}>
                      <Typography variant="h6">{transaction.merchant}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {format(parseISO(transaction.date), 'MMM dd, yyyy')}
                      </Typography>
                      <Box mt={1}>
                        <Chip
                          label={transaction.category}
                          size="small"
                          icon={<span>{getCategoryIcon(transaction.category)}</span>}
                          sx={{
                            backgroundColor: getCategoryColor(transaction.category),
                            color: 'white',
                          }}
                        />
                        {transaction.manuallyEdited && (
                          <Chip
                            label="Edited"
                            size="small"
                            sx={{ ml: 1 }}
                            variant="outlined"
                          />
                        )}
                        {transaction.confidence && transaction.confidence < 0.7 && (
                          <Chip
                            label="Low Confidence"
                            size="small"
                            color="warning"
                            sx={{ ml: 1 }}
                          />
                        )}
                      </Box>
                    </Box>
                    <Box display="flex" alignItems="center" gap={1}>
                      <Typography variant="h5" color="primary">
                        ${transaction.amount.toFixed(2)}
                      </Typography>
                      <IconButton
                        size="small"
                        onClick={() => handleEditClick(transaction)}
                      >
                        <EditIcon />
                      </IconButton>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            ))}
          </>
        )}
      </Container>

      {/* Edit Dialog */}
      <Dialog open={!!editingTransaction} onClose={handleCloseDialog}>
        <DialogTitle>Edit Transaction</DialogTitle>
        <DialogContent>
          <Box pt={1}>
            <Typography variant="subtitle2" gutterBottom>
              Merchant: {editingTransaction?.merchant}
            </Typography>
            <Typography variant="subtitle2" gutterBottom>
              Amount: ${editingTransaction?.amount.toFixed(2)}
            </Typography>

            <FormControl fullWidth sx={{ mt: 2 }}>
              <InputLabel>Category</InputLabel>
              <Select
                value={selectedCategory}
                label="Category"
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                {categories.map((category) => (
                  <MenuItem key={category.id} value={category.name}>
                    {category.icon} {category.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              fullWidth
              label="Subcategory (Optional)"
              value={selectedSubcategory}
              onChange={(e) => setSelectedSubcategory(e.target.value)}
              sx={{ mt: 2 }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button onClick={handleSaveEdit} variant="contained">
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
