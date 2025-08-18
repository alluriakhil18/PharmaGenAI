const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const axios = require('axios');
const connectDB = require('./config/db');
const authRoutes = require('./routes/auth');
const mongoose = require('mongoose');
const FormData = require('form-data');
const fs = require('fs');

require('dotenv').config();

// Database connections
mongoose.connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log("✅ MongoDB Connected"))
  .catch(err => console.error("❌ MongoDB Connection Error:", err));

const app = express();
connectDB();

// CORS configuration
const corsOptions = {
    origin: [
        'http://localhost:3000', // Frontend React app
        'http://localhost:5055', // Tumor model
        'http://localhost:7001'  // FastAPI backend
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Model-Type', 'X-Debug'],
    optionsSuccessStatus: 204
};

// Apply CORS middleware once
app.use(cors(corsOptions));

// Middleware setup
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);

// ======================= Existing Models ======================= 

app.post('/api/drl-action', async (req, res) => {
    try {
        const { state } = req.body;
        const payload = { SMILES: state };
        const response = await axios.post('http://localhost:8000/predict/', payload);
        res.json(response.data);
    } catch (error) {
        console.error("DRL Action Error:", error);
        res.status(500).json({ error: "DRL prediction failed" });
    }
});

// Reinforcement Route
app.post('/api/reinforcement', async (req, res) => {
    try {
        const { state } = req.body;
        const payload = { SMILES: state };
        const response = await axios.post('http://localhost:8000/predict/reinforcement', payload);
        res.json(response.data);
    } catch (error) {
        console.error("Reinforcement Error:", error);
        res.status(500).json({ error: "Reinforcement prediction failed" });
    }
});

// ChemBERT Route
app.post('/api/chembert', async (req, res) => {
    try {
        const { state } = req.body;
        const payload = { SMILES: state };
        const response = await axios.post('http://localhost:5001/predict-chembert', payload);
        res.json(response.data);
    } catch (error) {
        console.error("ChemBERT Error:", error);
        res.status(500).json({ error: "ChemBERT prediction failed" });
    }
});

app.post('/api/predict', async (req, res) => {
    try {
        const { sequence } = req.body;
        
        if (!sequence || sequence.length < 10 || sequence.length > 1000) {
            return res.status(400).json({ error: 'Invalid sequence' });
        }

        // Assuming predictionCache is defined elsewhere
        const predictionCache = new Map(); // Note: This should be moved to a persistent store for production
        const cached = predictionCache.get(sequence);
        if (cached && (Date.now() - cached.timestamp < CACHE_TTL)) {
            return res.json(cached.data);
        }

        let pdbData, source = 'esmfold';
        try {
            const response = await axios.post(
                'https://api.esmatlas.com/foldSequence/v1/pdb/',
                sequence,
                { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 120000 }
            );
            pdbData = response.data;
        } catch (error) {
            console.error('ESMfold API Error:', error);
            pdbData = generateEnhancedPDB(sequence);
            source = 'fallback';
        }

        const result = { 
            pdb: pdbData, 
            plDDT: calculatePLDDT(pdbData),
            secondaryStructure: predictSecondaryStructure(pdbData),
            source,
            timestamp: new Date().toISOString()
        };
        predictionCache.set(sequence, { data: result, timestamp: Date.now() });

        res.json(result);
    } catch (error) {
        console.error('Protein Prediction Error:', error);
        res.status(500).json({ error: 'Prediction failed' });
    }
});

// ======================= Helper Functions =======================
function calculatePLDDT(pdbData) {
    try {
        const lines = pdbData.split('\n');
        let sum = 0, count = 0;
        lines.forEach(line => {
            if (line.startsWith('ATOM')) {
                const bFactor = parseFloat(line.substring(60, 66).trim());
                if (!isNaN(bFactor)) {
                    sum += bFactor;
                    count++;
                }
            }
        });
        return count > 0 ? (sum / count).toFixed(2) : 0;
    } catch (err) {
        console.error('PLDDT Calculation Error:', err);
        return 0;
    }
}

function predictSecondaryStructure(pdbData) {
    // Placeholder: Implement or import actual logic
    return {};
}

function generateEnhancedPDB(sequence) {
    // Placeholder: Implement or import actual logic
    return '';
}

// ======================= Error Handling =======================
app.use((err, req, res, next) => {
    console.error('Server Error:', err.stack);
    res.setHeader('Access-Control-Allow-Origin', corsOptions.origin.includes(req.get('origin')) ? req.get('origin') : 'http://localhost:3000');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.status(500).json({ 
        error: 'Internal server error',
        details: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// ======================= Server Startup =======================
const PORT = process.env.PORT || 7077;
const server = app.listen(PORT, () => 
    console.log(`Server running on port ${PORT}`));

process.on('SIGTERM', () => {
    server.close(() => process.exit(0));
});

process.on('SIGINT', () => {
    server.close(() => process.exit(0));
});