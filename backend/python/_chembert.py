from flask import Flask, request, jsonify
from flask_cors import CORS  # Import CORS to enable cross-origin requests
import torch
import json
from tokenizers import Tokenizer
from tokenizers.models import BPE
import torch.nn as nn
import torch.nn.functional as F

app = Flask(__name__)

# Enable CORS for all domains.  This is the most permissive setting.
CORS(app)

# ----------------------------
# Load Tokenizer & Vocab
# ----------------------------

# Load vocab
try:
    with open("updated_vocab.json", "r") as f:
        vocab = json.load(f)
except FileNotFoundError:
    print("Error: updated_vocab.json not found.  Please make sure it is in the same directory as the script.")
    raise  # Re-raise the exception to stop the program

# Load tokenizer from vocab and merges
try:
    bpe_model = BPE.from_file("updated_vocab.json", "merges.txt")
    tokenizer = Tokenizer(bpe_model)
    tokenizer.add_special_tokens(['<mask>'])
except FileNotFoundError:
    print("Error: merges.txt not found.  Please make sure it is in the same directory as the script.")
    raise  # Re-raise the exception to stop the program

# ----------------------------
# Define Model Architecture
# ----------------------------

class RoBERTaEmbedding(nn.Module):
    def __init__(self, vocab_size, embed_dim=256, max_len=128):
        super().__init__()
        self.token_embed = nn.Embedding(vocab_size, embed_dim)
        self.position_embed = nn.Embedding(max_len, embed_dim)
        self.norm = nn.LayerNorm(embed_dim)
        self.dropout = nn.Dropout(0.1)

    def forward(self, input_ids):
        positions = torch.arange(0, input_ids.size(1)).unsqueeze(0).to(input_ids.device)
        x = self.token_embed(input_ids) + self.position_embed(positions)
        return self.dropout(self.norm(x))

class MultiHeadSelfAttention(nn.Module):
    def __init__(self, embed_dim, num_heads):
        super().__init__()
        self.num_heads = num_heads
        self.head_dim = embed_dim // num_heads
        self.q_proj = nn.Linear(embed_dim, embed_dim)
        self.k_proj = nn.Linear(embed_dim, embed_dim)
        self.v_proj = nn.Linear(embed_dim, embed_dim)
        self.out_proj = nn.Linear(embed_dim, embed_dim)
        self.dropout = nn.Dropout(0.1)

    def forward(self, x):
        B, T, D = x.size()
        Q = self.q_proj(x)
        K = self.k_proj(x)
        V = self.v_proj(x)
        scores = torch.matmul(Q, K.transpose(-2, -1)) / (D ** 0.5)
        weights = torch.softmax(scores, dim=-1)
        out = torch.matmul(weights, V)
        return self.dropout(self.out_proj(out))

class CustomTransformerBlock(nn.Module):
    def __init__(self, embed_dim, num_heads, ff_hidden=512):
        super().__init__()
        self.attn = MultiHeadSelfAttention(embed_dim, num_heads)
        self.norm1 = nn.LayerNorm(embed_dim)
        self.ff = nn.Sequential(
            nn.Linear(embed_dim, ff_hidden),
            nn.ReLU(),
            nn.Linear(ff_hidden, embed_dim),
        )
        self.norm2 = nn.LayerNorm(embed_dim)
        self.dropout = nn.Dropout(0.1)

    def forward(self, x):
        x = self.norm1(x + self.attn(x))
        x = self.norm2(x + self.dropout(self.ff(x)))
        return x

class RoBERTaForMaskedLM(nn.Module):
    def __init__(self, vocab_size, embed_dim=256, num_layers=4, max_len=128):
        super().__init__()
        self.embedding = RoBERTaEmbedding(vocab_size, embed_dim, max_len)
        self.encoder = nn.Sequential(*[
            CustomTransformerBlock(embed_dim, num_heads=8)
            for _ in range(num_layers)
        ])
        self.lm_head = nn.Linear(embed_dim, vocab_size)

    def forward(self, input_ids):
        x = self.embedding(input_ids)
        x = self.encoder(x)
        return self.lm_head(x)

# ----------------------------
# Load Model from state_dict
# ----------------------------

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

model = RoBERTaForMaskedLM(len(vocab))
try:
    model.load_state_dict(torch.load("model.pth", map_location=device))
except FileNotFoundError:
    print("Error: model.pth not found.  Please make sure it is in the same directory as the script.")
    raise  # Re-raise the exception to stop the program

model.to(device)
model.eval()

# ----------------------------
# Prediction Functions
# ----------------------------

def encode_input(smiles, tokenizer, vocab):
    tokens = []
    print(f"Original SMILES: {smiles}")
    encoded = tokenizer.encode(smiles)
    print(f"Encoded Tokens: {encoded.tokens}")
    print(f"Encoded Token IDs: {encoded.ids}")

    for token in encoded.tokens:
        if token == "<mask>":
            tokens.append(vocab["<mask>"])
        else:
            tokens.append(vocab.get(token, vocab["[UNK]"]))
    return torch.tensor(tokens).unsqueeze(0).to(device)

def predict(smiles_input):
    input_ids = encode_input(smiles_input, tokenizer, vocab)
    print(f"Input IDs: {input_ids}")

    mask_token_id = vocab["<mask>"]
    print(f"Mask Token ID: {mask_token_id}")

    mask_indices = (input_ids == mask_token_id).nonzero(as_tuple=True)[1]
    print(f"Mask Indices: {mask_indices}")

    if len(mask_indices) == 0:
        return "No <mask> token found in input!"

    mask_index = mask_indices[0].item()

    with torch.no_grad():
        logits = model(input_ids)
        mask_logits = logits[0, mask_index]

        # Convert to probabilities
        probs = F.softmax(mask_logits, dim=-1)

        # Get top 5 predictions
        topk_probs, topk_indices = torch.topk(probs, k=5)
        topk_probs = topk_probs.cpu().numpy()
        topk_indices = topk_indices.cpu().numpy()

        results = []
        for prob, token_id in zip(topk_probs, topk_indices):
            try:
                token = list(vocab.keys())[list(vocab.values()).index(token_id)]
            except IndexError:
                token = "[OOV]"  # Handle out-of-vocabulary
            results.append(f"{token} ({prob:.4f})")

        # Combine top 5 into a single string for display
        return "Top 5 Predictions:\n" + "\n".join(results)

# ----------------------------
# Flask Routes
# ----------------------------

@app.route('/')
def home():
    return "ChemBERT SMILES Mask Token Prediction API"

@app.route('/predict-chembert', methods=['POST'])
def predict_chembert():
    try:
        data = request.get_json()  # Use get_json() to handle JSON data
        if not data or 'user_input' not in data:
            return jsonify({"error": "Invalid request.  'user_input' is missing."}), 400
        smiles_input = data['user_input']
        predicted_smiles = predict(smiles_input)
        return jsonify({"prediction": predicted_smiles})
    except Exception as e:
        return jsonify({"error": f"An error occurred: {str(e)}"}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5009)
