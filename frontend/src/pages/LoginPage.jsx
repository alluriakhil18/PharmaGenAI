import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const LoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (username && password) {
      try {
        const response = await axios.post(
          'http://localhost:5000/api/auth/login',
          { username, password },
          { withCredentials: true }
        );

        if (response.data.success) {
          setMessage('Login successful!');
          navigate('/dashboard');
        } else {
          setMessage('Invalid credentials.');
        }
      } catch (error) {
        console.error('Error during login:', error);
        setMessage('An error occurred. Please try again.');
      }
    } else {
      setMessage('Please enter both username and password.');
    }
  };

  const handleSignUpRedirect = () => {
    navigate('/signup');
  };

  const styles = {
    container: {
      height: '100vh',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      fontFamily: `'Segoe UI', Tahoma, Geneva, Verdana, sans-serif`,
      background: 'linear-gradient(135deg, #e0f7fa, #f1f8e9, #e8f5e9)',
      color: '#2e3d49',
    },
    formContainer: {
      background: 'rgba(255, 255, 255, 0.85)',
      backdropFilter: 'blur(10px)',
      borderRadius: '24px',
      padding: '50px 40px',
      maxWidth: '450px',
      width: '100%',
      boxShadow:
        '0 20px 60px rgba(0, 0, 0, 0.1), 0 1px 2px rgba(0, 0, 0, 0.05), 0 0 0 1px rgba(255, 255, 255, 0.12) inset, 0 80px 60px -60px rgba(77, 182, 172, 0.3) inset',
    },
    title: {
      fontSize: '2.4rem',
      fontWeight: 700,
      color: '#00695c',
      marginBottom: '35px',
      textAlign: 'center',
    },
    input: {
      padding: '16px 20px',
      margin: '16px 0',
      borderRadius: '12px',
      border: '1px solid rgba(178, 223, 219, 0.5)',
      width: '100%',
      fontSize: '1.05rem',
      outline: 'none',
      backgroundColor: 'rgba(255, 255, 255, 0.9)',
      color: '#004d40',
      boxShadow: '0 2px 10px rgba(0, 0, 0, 0.02)',
    },
    button: {
      background: 'linear-gradient(to right, #26a69a, #00897b)',
      color: '#ffffff',
      padding: '16px 20px',
      borderRadius: '12px',
      cursor: 'pointer',
      width: '100%',
      fontSize: '1.1rem',
      fontWeight: 600,
      border: 'none',
      marginTop: '28px',
      boxShadow: '0 4px 15px rgba(0, 137, 123, 0.25)',
    },
    message: {
      color: '#d32f2f',
      marginTop: '14px',
      fontWeight: 500,
      fontSize: '0.95rem',
      padding: '10px 15px',
      borderRadius: '8px',
      backgroundColor: 'rgba(211, 47, 47, 0.08)',
    },
    signUpLink: {
      marginTop: '24px',
      color: '#00796b',
      fontSize: '0.95rem',
      textAlign: 'center',
      fontWeight: 500,
      cursor: 'pointer',
    },
  };

  return (
    <div style={styles.container}>
      <div style={styles.formContainer}>
        <h2 style={styles.title}>LOGIN</h2>
        <form onSubmit={handleLogin}>
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            style={styles.input}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={styles.input}
            required
          />
          <button type="submit" style={styles.button}>
            Login
          </button>
        </form>
        {message && <p style={styles.message}>{message}</p>}
        <p style={styles.signUpLink} onClick={handleSignUpRedirect}>
          Don't have an account? Sign up
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
