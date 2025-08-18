const express = require('express');
const router = express.Router();
const axios = require('axios');

// Cache setup
const predictionCache = new Map();
const CACHE_TTL = 3600000;

// Clean cache every 10 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of predictionCache.entries()) {
    if (now - value.timestamp > CACHE_TTL) predictionCache.delete(key);
  }
}, 600000);

// Health check
router.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date(),
    cacheSize: predictionCache.size,
    memoryUsage: process.memoryUsage()
  });
});

// Prediction endpoint
router.post('/predict', async (req, res) => {
  try {
    const { sequence } = req.body;
    if (!sequence || typeof sequence !== 'string' || sequence.length < 10 || sequence.length > 1000) {
      return res.status(400).json({ error: 'Invalid sequence' });
    }

    const cached = predictionCache.get(sequence);
    if (cached && (Date.now() - cached.timestamp < CACHE_TTL)) return res.json(cached.data);

    let pdbData, source = 'esmfold', attempts = 0;
    while (attempts < 2) {
      try {
        const response = await axios.post('https://api.esmatlas.com/foldSequence/v1/pdb/', sequence, {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          timeout: 120000
        });
        pdbData = response.data;
        break;
      } catch {
        attempts++;
        if (attempts >= 2) {
          pdbData = generateEnhancedPDB(sequence);
          source = 'fallback';
        } else {
          await new Promise(r => setTimeout(r, 2000));
        }
      }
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

  } catch (err) {
    res.status(500).json({ error: 'Prediction failed', suggestion: 'Try a different sequence' });
  }
});

function calculatePLDDT(pdbData) {
  const lines = pdbData.split('\n');
  let sum = 0, count = 0;
  lines.forEach(line => {
    if (line.startsWith('ATOM')) {
      const b = parseFloat(line.substring(60, 66).trim());
      if (!isNaN(b)) { sum += b; count++; }
    }
  });
  return count > 0 ? (sum / count).toFixed(2) : 0;
}

function predictSecondaryStructure(pdbData) {
  const lines = pdbData.split('\n'), caAtoms = [], structure = [];
  lines.forEach(line => {
    if (line.startsWith('ATOM') && line.substring(12, 16).trim() === 'CA') {
      caAtoms.push({
        x: parseFloat(line.substring(30, 38).trim()),
        y: parseFloat(line.substring(38, 46).trim()),
        z: parseFloat(line.substring(46, 54).trim()),
        resNum: parseInt(line.substring(22, 26).trim()),
        bFactor: parseFloat(line.substring(60, 66).trim())
      });
    }
  });

  for (let i = 0; i < caAtoms.length; i++) {
    const prev = i > 0 ? caAtoms[i - 1] : null;
    const next = i < caAtoms.length - 1 ? caAtoms[i + 1] : null;
    const angle = prev && next ? calculateAngle(prev, caAtoms[i], next) : 0;
    structure.push({ resNum: caAtoms[i].resNum, ssType: angle > 70 && angle < 120 ? 'H' : angle > 120 && angle < 180 ? 'E' : 'C' });
  }

  return structure;
}

function calculateAngle(a, b, c) {
  const ba = { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
  const bc = { x: c.x - b.x, y: c.y - b.y, z: c.z - b.z };
  const dot = ba.x * bc.x + ba.y * bc.y + ba.z * bc.z;
  const magA = Math.sqrt(ba.x ** 2 + ba.y ** 2 + ba.z ** 2);
  const magB = Math.sqrt(bc.x ** 2 + bc.y ** 2 + bc.z ** 2);
  return Math.acos(dot / (magA * magB)) * (180 / Math.PI);
}

function generateEnhancedPDB(sequence) {
  let pdb = 'HEADER GENERATED PROTEIN STRUCTURE\n';
  let atomNum = 1, residueNum = 1;
  sequence.split('').forEach((aa, idx) => {
    const x = idx * 1.5, y = Math.sin(idx * 0.5) * 5, z = Math.cos(idx * 0.5) * 5;
    pdb += `ATOM ${atomNum.toString().padStart(5)} N ${aa} A${residueNum.toString().padStart(4)} ${x.toFixed(3)} ${y.toFixed(3)} ${z.toFixed(3)} 1.00 70.00 N\n`;
    atomNum++;
    pdb += `ATOM ${atomNum.toString().padStart(5)} CA ${aa} A${residueNum.toString().padStart(4)} ${(x + 1).toFixed(3)} ${(y + 0.5).toFixed(3)} ${(z + 0.5).toFixed(3)} 1.00 70.00 C\n`;
    atomNum++;
    residueNum++;
  });
  pdb += 'TER\nEND\n';
  return pdb;
}

module.exports = router;
