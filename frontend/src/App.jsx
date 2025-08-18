import React from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignUpPage';
import Dashboard from './pages/Dashboard';
import OTPVerificationPage from './pages/OTPVerificationPage';
import MobileVerificationPage from './pages/MobileVerificationPage';
import UseModel from './pages/UseModel';
import Reinforcement from './pages/reinforcement';
import Diagnosis from './pages/Diagnosis';
import ChemBERT from './pages/chemBERT'; 
import ProteinPredictor from './pages/ProteinPredictor'; 
import CTImage from './pages/CTImage';
import ProteinToSmilesConverter from './pages/ProteinToSmilesConverter';
import AutoDocking from './pages/AutoDocking';
import Vit from './pages/Vit';
import Visualization from './pages/Visualization';
import "./styles/App.css";

const App = () => {
  return (
    <Router>
      <div className="app-container">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/verify-otp" element={<OTPVerificationPage />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/chembert" element={<ChemBERT />} /> {/* Corrected this line */}
          <Route path="/use-model" element={<UseModel />} />
          <Route path="/reinforcement" element={<Reinforcement />} />
          <Route path="/diagnosis" element={<Diagnosis />} />
          <Route path="/verify-mobile" element={<MobileVerificationPage />} />
          <Route path="/proteinpredictor" element={<ProteinPredictor />} /> {/* Updated route for ProteinPredictor */}
          <Route path="/ctimage" element={<CTImage />} />
          <Route path="/Visualization" element={<Visualization />} />
          <Route path="/proteintosmilesconverter" element={<ProteinToSmilesConverter />} />
          <Route path="/autodocking" element={<AutoDocking />} />
          <Route path="/vit" element={<Vit />} />
        </Routes>
      </div>
    </Router>
  );
};

export default App;
