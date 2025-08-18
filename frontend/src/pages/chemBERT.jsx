import React, { useState } from 'react';
import axios from 'axios';
// import "../styles/chemBERT.css"; // Removed CSS import - causing error

const ChemBERT = () => {
  const [smiles, setSmiles] = useState('');
  const [prediction, setPrediction] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);



  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!smiles.trim()) {
      setError("Please enter a SMILES string.");
      return;
    }

    setLoading(true);
    setError(null);
    setPrediction('');

    try {
      const response = await axios.post("http://localhost:5009/predict-chembert", {
        user_input: smiles,
      });



      // Assuming your backend returns prediction in `response.data.prediction`
      const result = response.data.prediction || JSON.stringify(response.data, null, 2);
      setPrediction(result);
    } catch (err) {
      console.error(err);
      setError('Error fetching prediction. Please try again.');
    }

    setLoading(false);
  };

  return (
    <div className="chembert-container" style={{ fontFamily: 'Arial, sans-serif', padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
      <h2 style={{ color: '#2c3e50', textAlign: 'center', marginBottom: '20px' }}>SMILES Mask Token Predictor</h2>
      <form onSubmit={handleSubmit} style={{ backgroundColor: '#fff', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)' }}>
        <label style={{ display: 'block', marginBottom: '10px', color: '#34495e' }}>
          Enter SMILES string (use &lt;mask&gt; for masked token):
        </label>
        <input
          type="text"
          value={smiles}
          onChange={(e) => setSmiles(e.target.value)}
          required
          className="chembert-input"
          style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #bdc3c7', marginBottom: '20px', boxSizing: 'border-box' }}
        />
        <button
          type="submit"
          className="chembert-button"
          style={{ backgroundColor: '#4CAF50', color: 'white', padding: '10px 20px', borderRadius: '4px', border: 'none', cursor: 'pointer', fontSize: '16px' }}
        >
          Predict
        </button>
      </form>

      {loading && <p className="chembert-loading" style={{ color: '#3498db', marginTop: '10px' }}>Predicting...</p>}
      {error && <p className="chembert-error" style={{ color: '#e74c3c', marginTop: '10px' }}>{error}</p>}

      {prediction && (
        <div className="chembert-result" style={{ marginTop: '20px', backgroundColor: '#ecf0f1', padding: '15px', borderRadius: '4px' }}>
          <strong style={{ color: '#2c3e50' }}>Prediction:</strong>
          <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', margin: '10px 0', color: '#7f8c8d' }}>{prediction}</pre>
        </div>
      )}
    </div>
  );
};

export default ChemBERT;
