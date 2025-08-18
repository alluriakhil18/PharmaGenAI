import React, { useState } from "react";
import Navbar from "../components/Navbar";
import axios from "axios";
import RDKitMolecule from "./RDKitMolecule";
import "../styles/UseModel.css";

const reinforcement = () => {
  const [inputData, setInputData] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handlePrediction = async () => {
    try {
      setError(null);
      const response = await axios.post("http://localhost:5000/api/reinforcement", {
        state: inputData,
      });
      console.log(response.data)
      setResult(response.data);
    } catch (err) {
      console.error("Error fetching prediction:", err);
      setError("Failed to get prediction. Please try again.");
    }
  };

  return (
    <>
      <Navbar />
      <div className="model-page-container">
        <div className="input-section">
          <h2>Use the DRL Model</h2>
          <p>Enter SMILES string to let the model predict potential drug molecules.</p>
          <textarea
            className="textarea"
            value={inputData}
            onChange={(e) => setInputData(e.target.value)}
            placeholder="Enter SMILES (e.g., CCO)"
          />
          <button className="button" onClick={handlePrediction}>
            Predict Molecule
          </button>
          {error && <div className="error">{error}</div>}
        </div>

        <div className="results-section">
          {result && result.top_results && (
            <>
              <h3>Top Results</h3>
              <div className="boxes-container">
                {result.top_results.slice(0, 5).map((item, index) => (
                  <div key={index} className="box">
                    <div className="left-side">
                      <RDKitMolecule smiles={item} width={200} height={200} />
                    </div>
                    <div className="right-side">
                      <p>
                        <strong>SMILE:</strong> {item}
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

export default reinforcement;
