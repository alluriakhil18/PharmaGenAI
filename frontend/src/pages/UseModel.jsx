import React, { useState } from "react";
import Navbar from "../components/Navbar";
import axios from "axios";
import RDKitMolecule from "./RDKitMolecule";

const UseModel = () => {
  const [inputData, setInputData] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [isButtonHovered, setIsButtonHovered] = useState(false);

  const handlePrediction = async () => {
    try {
      setError(null);
      const response = await axios.post("http://localhost:5000/api/drl-action", {
        state: inputData,
      });
      setResult(response.data);
    } catch (err) {
      console.error("Error fetching prediction:", err);
      setError("Failed to get prediction. Please try again.");
    }
  };

  // Inline styles
  const styles = {
    pageContainer: {
      padding: '80px 20px',
      margin: '0',
      background: 'linear-gradient(135deg, #c3e2ff 0%, #f0d4ff 50%, #ffd4d4 100%)',
      minHeight: '100vh',
      fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, sans-serif",
      color: '#1f2937',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
    },
    inputSection: {
      background: 'rgba(255, 255, 255, 0.15)',
      backdropFilter: 'blur(12px)',
      padding: '40px 20px',
      borderRadius: '0',
      marginBottom: '40px',
      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
      border: '1px solid rgba(255, 255, 255, 0.2)',
      width: '100%',
      textAlign: 'center',
      animation: 'fadeIn 0.5s ease-out',
    },
    inputHeading: {
      marginTop: '0',
      marginBottom: '10px',
      fontSize: '2.5rem',
      fontWeight: '700',
      color: '#1f2937',
      background: 'linear-gradient(90deg, #3b82f6 0%, #9333ea 100%)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
    },
    inputParagraph: {
      marginBottom: '20px',
      fontSize: '1.2rem',
      color: '#4b5563',
      fontWeight: '400',
      maxWidth: '800px',
      margin: '0 auto',
    },
    textarea: {
      width: '100%',
      maxWidth: '600px',
      height: '120px',
      padding: '12px',
      marginBottom: '20px',
      fontSize: '16px',
      borderRadius: '8px',
      border: '1px solid rgba(255, 255, 255, 0.3)',
      background: 'rgba(255, 255, 255, 0.1)',
      color: '#1f2937',
      outline: 'none',
      resize: 'none',
      transition: 'border-color 0.3s ease',
      display: 'block',
      margin: '0 auto',
    },
    button: {
      padding: '12px 24px',
      fontSize: '16px',
      fontWeight: '600',
      color: '#fff',
      background: isButtonHovered
        ? 'linear-gradient(90deg, #2563eb 0%, #7c3aed 100%)'
        : 'linear-gradient(90deg, #3b82f6 0%, #9333ea 100%)',
      border: 'none',
      borderRadius: '8px',
      cursor: 'pointer',
      transform: isButtonHovered ? 'scale(1.05)' : 'scale(1)',
      boxShadow: isButtonHovered
        ? '0 6px 20px rgba(59, 130, 246, 0.5)'
        : '0 4px 14px rgba(59, 130, 246, 0.3)',
      transition: 'transform 0.3s ease, box-shadow 0.3s ease, background 0.3s ease',
    },
    error: {
      marginTop: '15px',
      padding: '10px',
      fontWeight: '600',
      color: '#fff',
      background: 'rgba(255, 75, 75, 0.9)',
      borderRadius: '8px',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)',
      maxWidth: '400px',
      margin: '0 auto',
    },
    resultsSection: {
      marginTop: '20px',
      width: '100%',
      padding: '0 20px',
      animation: 'fadeIn 0.5s ease-out',
    },
    resultsHeading: {
      marginBottom: '20px',
      fontSize: '2rem',
      fontWeight: '600',
      color: '#1f2937',
      textAlign: 'center',
    },
    boxesContainer: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
      gap: '20px',
      width: '100%',
      maxWidth: '1200px',
      margin: '0 auto',
    },
    box: {
      background: 'rgba(255, 255, 255, 0.25)',
      backdropFilter: 'blur(12px)',
      border: '1px solid rgba(255, 255, 255, 0.2)',
      borderRadius: '12px',
      overflow: 'hidden',
      boxShadow: '0 6px 20px rgba(0, 0, 0, 0.1)',
      display: 'flex',
      flexDirection: 'row',
      transition: 'transform 0.3s ease, box-shadow 0.3s ease',
      ':hover': {
        transform: 'translateY(-5px)',
        boxShadow: '0 10px 24px rgba(59, 130, 246, 0.25)',
      },
      animation: 'fadeIn 0.5s ease-out',
    },
    leftSide: {
      flex: '1',
      backgroundColor: 'rgba(255, 255, 255, 0.9)',
      padding: '15px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
    rightSide: {
      flex: '2',
      padding: '15px',
      textAlign: 'left',
      color: '#1f2937',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
    },
    rightSideStrong: {
      color: '#1f2937',
      fontWeight: '600',
    },
  };

  // Keyframes for animation
  const keyframes = `
    @keyframes fadeIn {
      from {
        opacity: 0;
        transform: translateY(20px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
  `;

  return (
    <>
      <style>{keyframes}</style>
      <div style={styles.pageContainer}>
        <Navbar />
        <div style={styles.inputSection}>
          <h2 style={styles.inputHeading}>Use the DRL Model</h2>
          <p style={styles.inputParagraph}>
            Enter SMILES string to predict potential drug molecules.
          </p>
          <textarea
            style={styles.textarea}
            value={inputData}
            onChange={(e) => setInputData(e.target.value)}
            placeholder="Enter SMILES (e.g., CCO)"
          />
          <button
            style={styles.button}
            onClick={handlePrediction}
            onMouseEnter={() => setIsButtonHovered(true)}
            onMouseLeave={() => setIsButtonHovered(false)}
          >
            Predict Molecule
          </button>
          {error && <div style={styles.error}>{error}</div>}
        </div>

        <div style={styles.resultsSection}>
          {result && result.top_results && (
            <>
              <h3 style={styles.resultsHeading}>Top Results</h3>
              <div style={styles.boxesContainer}>
                {result.top_results.slice(0, 5).map((item, index) => (
                  <div key={index} style={styles.box}>
                    <div style={styles.leftSide}>
                      <RDKitMolecule smiles={item.SMILES} width={200} height={200} />
                    </div>
                    <div style={styles.rightSide}>
                      <p>
                        <strong style={styles.rightSideStrong}>SMILE:</strong> {item.SMILES}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default UseModel;