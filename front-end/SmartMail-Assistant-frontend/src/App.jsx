import { Container, Typography, TextField, FormControl, InputLabel, Button, Snackbar, Alert, Paper, Grid, IconButton } from "@mui/material";
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import CircularProgress from '@mui/material/CircularProgress';
import Box from '@mui/material/Box';
import SendIcon from '@mui/icons-material/Send';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import EmailIcon from '@mui/icons-material/Email';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import { ThemeProvider } from '@mui/material/styles';
import React from 'react';
import axios from 'axios';
import theme from './theme';

const App = () => {
  const [emailContent, setEmailContent] = React.useState('');
  const [tone, setTone] = React.useState('');
  const [generatedReply, setGeneratedReply] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const [snackbar, setSnackbar] = React.useState({ open: false, message: '', severity: 'success' });

  const handleSubmit = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.post('http://localhost:8080/api/email/generate', {
        emailContent,
        tone,
      });
      setGeneratedReply(response.data);
      setSnackbar({ open: true, message: 'Reply generated successfully!', severity: 'success' });
    } catch (err) {
      console.error("Error generating reply:", err);
      setError('Failed to generate reply. Please try again.');
      setSnackbar({ open: true, message: 'Failed to generate reply. Please try again.', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (generatedReply) {
      try {
        await navigator.clipboard.writeText(generatedReply);
        setSnackbar({ open: true, message: 'Copied to clipboard!', severity: 'success' });
      } catch (err) {
        console.error('Failed to copy to clipboard:', err);
        setSnackbar({ open: true, message: 'Failed to copy to clipboard.', severity: 'error' });
      }
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <Box sx={{
        backgroundColor: 'background.default',
        minHeight: '100vh',
        p: { xs: 2, sm: 4 },
      }}>
        <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
          {/* Header Section */}
          <Box sx={{ textAlign: 'center', mb: 5 }}>
            <Box sx={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              mb: 2,
              p: 2,
              borderRadius: 2,
              backgroundColor: 'primary.main',
              color: 'white',
            }}>
              <SmartToyIcon sx={{ fontSize: 48 }} />
            </Box>
            <Typography
              variant="h4"
              sx={{
                color: 'text.primary',
                mb: 1.5,
                fontSize: { xs: '1.75rem', sm: '2.5rem' },
              }}
            >
              SmartMail Assistant
            </Typography>
            <Typography
              variant="h6"
              sx={{
                color: 'text.secondary',
                fontSize: { xs: '1rem', sm: '1.125rem' },
              }}
            >
              AI-Powered Email Reply Generator
            </Typography>
          </Box>

          {/* Main Content */}
          <Grid container spacing={3}>
            {/* Input Section */}
            <Grid item xs={12} md={6}>
              <Paper
                sx={{
                  p: { xs: 3, sm: 4 },
                  backgroundColor: 'background.paper',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                  <EmailIcon sx={{ mr: 2, color: 'primary.main' }} />
                  <Typography
                    variant="h6"
                    sx={{
                      color: 'text.primary',
                      fontSize: { xs: '1.125rem', sm: '1.25rem' },
                    }}
                  >
                    Email Content
                  </Typography>
                </Box>

                <TextField
                  label="Email Content"
                  multiline
                  rows={6}
                  variant="outlined"
                  fullWidth
                  value={emailContent}
                  onChange={(e) => setEmailContent(e.target.value)}
                  sx={{ mb: 3 }}
                  placeholder="Paste the email you received here..."
                  aria-label="Email content input"
                />

                <FormControl fullWidth sx={{ mb: 3 }}>
                  <InputLabel>Select Tone</InputLabel>
                  <Select
                    value={tone}
                    label="Select Tone"
                    onChange={(e) => setTone(e.target.value)}
                    aria-label="Email tone selection"
                  >
                    <MenuItem value="">
                      <em>None</em>
                    </MenuItem>
                    <MenuItem value="formal">Formal</MenuItem>
                    <MenuItem value="professional">Professional</MenuItem>
                    <MenuItem value="friendly">Friendly</MenuItem>
                    <MenuItem value="casual">Casual</MenuItem>
                    <MenuItem value="enthusiastic">Enthusiastic</MenuItem>
                  </Select>
                </FormControl>

                <Button
                  variant="contained"
                  fullWidth
                  disabled={!emailContent || loading}
                  onClick={handleSubmit}
                  startIcon={loading ? <CircularProgress size={20} /> : <SendIcon />}
                  aria-label={loading ? 'Generating reply' : 'Generate reply'}
                >
                  {loading ? 'Generating Reply...' : 'Generate Reply'}
                </Button>
                {error && (
                  <Typography
                    color="error"
                    sx={{
                      mt: 2,
                      fontSize: '0.875rem',
                      fontWeight: 500,
                      textAlign: 'center',
                    }}
                  >
                    {error}
                  </Typography>
                )}
              </Paper>
            </Grid>

            {/* Output Section */}
            <Grid item xs={12} md={6}>
              <Paper
                sx={{
                  p: { xs: 3, sm: 4 },
                  backgroundColor: 'background.paper',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 9 }}>
                  <SmartToyIcon sx={{ mr: 2, color: 'primary.main' }} />
                  <Typography
                    variant="h6"
                    sx={{
                      color: 'text.primary',
                      fontSize: { xs: '1.125rem', sm: '1.25rem' },
                    }}
                  >
                    Generated Reply
                  </Typography>
                </Box>

                <TextField
                  fullWidth
                  multiline
                  rows={9}
                  variant="outlined"
                  value={generatedReply}
                  inputProps={{ readOnly: true }}
                  placeholder="Your AI-generated reply will appear here..."
                  sx={{ mb: 3 }}
                  aria-label="Generated reply output"
                />

                <Button
                  variant="outlined"
                  fullWidth
                  disabled={!generatedReply}
                  onClick={handleCopy}
                  startIcon={<ContentCopyIcon />}
                  aria-label="Copy reply to clipboard"
                >
                  Copy to Clipboard
                </Button>
              </Paper>
            </Grid>
          </Grid>

          {/* Footer */}
          <Box sx={{ mt: 6, textAlign: 'center' }}>
            <Typography
              variant="body2"
              sx={{
                color: 'text.secondary',
                fontSize: '0.875rem',
              }}
            >
              © 2024 SmartMail Assistant • Powered by AI Technology
            </Typography>
          </Box>

          {/* Snackbar */}
          <Snackbar
            open={snackbar.open}
            autoHideDuration={4000}
            onClose={() => setSnackbar({ ...snackbar, open: false })}
            anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
          >
            <Alert
              onClose={() => setSnackbar({ ...snackbar, open: false })}
              severity={snackbar.severity}
              sx={{
                width: '100%',
                borderRadius: 3,
                fontWeight: 600,
                fontSize: '0.9rem',
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              }}
            >
              {snackbar.message}
            </Alert>
          </Snackbar>
        </Container>
      </Box>
    </ThemeProvider>
  );
};

export default App;