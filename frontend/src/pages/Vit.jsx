import React, { useState } from 'react';

const ActivePage = () => {
  const [smiles, setSmiles] = useState('CC(=O)OC1=CC=CC=C1C(=O)O'); // default example
  const [prediction, setPrediction] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setSmiles(e.target.value);
    setPrediction('');
    setError('');
  };

  const handleSubmit = async () => {
    if (!smiles.trim()) {
      setError('⚠ Please enter a SMILES string!');
      return;
    }

    setLoading(true);
    setError('');
    setPrediction('');

    try {
      // Simulated API call - replace with your actual axios implementation
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Simulate random prediction for demo
      const predictions = ['Active', 'Inactive', 'Intermediate'];
      const randomPrediction = predictions[Math.floor(Math.random() * predictions.length)];
      setPrediction(randomPrediction);
      
      /* Replace this simulation with your actual API call:
      const response = await axios.post(
        'http://13.48.49.217:5005/predict',
        { smiles },
        { headers: { 'Content-Type': 'application/json' } }
      );
      setPrediction(response.data.predicted_class);
      */
    } catch (err) {
      console.error(err);
      setError('🚫 Failed to fetch prediction. Is the Flask server running?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    }}>
      <div style={{
        background: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(10px)',
        borderRadius: '24px',
        padding: '48px',
        maxWidth: '500px',
        width: '100%',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        border: '1px solid rgba(255, 255, 255, 0.2)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <h1 style={{
            color: '#1e3a8a',
            fontSize: '28px',
            fontWeight: '700',
            margin: '0 0 12px 0',
            letterSpacing: '-0.025em'
          }}>
            💊 Molecule Classifier using ViT
          </h1>
          <p style={{
            color: '#64748b',
            fontSize: '16px',
            lineHeight: '1.6',
            margin: '0'
          }}>
            Enter a SMILES string and predict whether it's{' '}
            <strong style={{ color: '#1e40af' }}>Active</strong>, <strong style={{ color: '#1e40af' }}>Inactive</strong>, or{' '}
            <strong style={{ color: '#1e40af' }}>Intermediate</strong>
          </p>
        </div>

        <div style={{ marginBottom: '24px' }}>
          <input
            type="text"
            value={smiles}
            onChange={handleChange}
            placeholder="e.g. CCC1=CC=CC=C1"
            style={{
              width: '100%',
              padding: '16px 20px',
              fontSize: '16px',
              border: '2px solid #e2e8f0',
              borderRadius: '12px',
              outline: 'none',
              transition: 'all 0.2s ease',
              backgroundColor: '#f8fafc',
              color: '#1e293b',
              boxSizing: 'border-box'
            }}
            onFocus={(e) => {
              e.target.style.borderColor = '#3b82f6';
              e.target.style.backgroundColor = '#ffffff';
              e.target.style.boxShadow = '0 0 0 3px rgba(59, 130, 246, 0.1)';
            }}
            onBlur={(e) => {
              e.target.style.borderColor = '#e2e8f0';
              e.target.style.backgroundColor = '#f8fafc';
              e.target.style.boxShadow = 'none';
            }}
          />
        </div>

        <button
          onClick={handleSubmit}
          disabled={loading}
          style={{
            width: '100%',
            padding: '16px 24px',
            fontSize: '16px',
            fontWeight: '600',
            color: 'white',
            background: loading ? '#94a3b8' : 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
            border: 'none',
            borderRadius: '12px',
            cursor: loading ? 'not-allowed' : 'pointer',
            transition: 'all 0.2s ease',
            transform: loading ? 'none' : 'translateY(0)',
            boxShadow: loading ? 'none' : '0 4px 12px rgba(59, 130, 246, 0.4)'
          }}
          onMouseEnter={(e) => {
            if (!loading) {
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = '0 8px 20px rgba(59, 130, 246, 0.4)';
            }
          }}
          onMouseLeave={(e) => {
            if (!loading) {
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = '0 4px 12px rgba(59, 130, 246, 0.4)';
            }
          }}
        >
          {loading ? '⏳ Predicting...' : '🚀 Predict'}
        </button>

        {error && (
          <div style={{
            marginTop: '24px',
            padding: '16px',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '12px',
            color: '#dc2626',
            fontSize: '14px',
            textAlign: 'center'
          }}>
            {error}
          </div>
        )}

        {prediction && (
          <div style={{
            marginTop: '24px',
            padding: '20px',
            background: 'linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)',
            border: '1px solid #93c5fd',
            borderRadius: '16px',
            textAlign: 'center',
            animation: 'fadeIn 0.5s ease-in'
          }}>
            <div style={{
              color: '#1e40af',
              fontSize: '16px',
              marginBottom: '8px'
            }}>
              🧬 Predicted Class:
            </div>
            <div style={{
              color: '#1e3a8a',
              fontSize: '24px',
              fontWeight: '700',
              letterSpacing: '-0.025em'
            }}>
              {prediction}
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default ActivePage;