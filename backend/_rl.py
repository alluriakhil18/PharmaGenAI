import re
import random
import numpy as np
from collections import deque
import matplotlib.pyplot as plt
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder

import os
import sys
import cv2
import tensorflow as tf
from patchify import patchify
import keras.backend as K
from fastapi import FastAPI, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
from typing import Annotated
import uuid
from PIL import Image
import io

import pandas as pd

from rdkit import Chem
from rdkit.Chem import Descriptors
from rdkit.Chem.Draw import MolToImage
from rdkit.Chem import AllChem  # Added missing import

from IPython.display import display 
import torch

from tensorflow.keras.layers import Dense
from tensorflow.keras.optimizers import Adam
from tensorflow.keras.models import Sequential
from stackRNN import StackAugmentedRNN
from data import GeneratorData

gen_data_path = '/Users/akhil/Desktop/sn/backend/chembl_22_clean_1576904_sorted_std_final (1).smi'
tokens = ['<', '>', '#', '%', ')', '(', '+', '-', '/', '.', '1', '0', '3', '2', '5', '4', '7',
          '6', '9', '8', '=', 'A', '@', 'C', 'B', 'F', 'I', 'H', 'O', 'N', 'P', 'S', '[', ']',
          '\\', 'c', 'e', 'i', 'l', 'o', 'n', 'p', 's', 'r', '\n']
gen_data = GeneratorData(training_data_path=gen_data_path, delimiter='\t', 
                         cols_to_read=[0], keep_header=True, tokens=tokens)
hidden_size = 1500
stack_width = 1500
stack_depth = 200
layer_type = 'GRU'
lr = 0.001
optimizer_instance = torch.optim.Adadelta
my_generator = StackAugmentedRNN(input_size=gen_data.n_characters, hidden_size=hidden_size,
                                 output_size=gen_data.n_characters, layer_type=layer_type,
                                 n_layers=1, is_bidirectional=False, has_stack=True,
                                 stack_width=stack_width, stack_depth=stack_depth, 
                                 use_cuda=None, 
                                 optimizer_instance=optimizer_instance, lr=lr)
my_generator.load_model('latest')
class DRLAgent:
    """
    Deep Reinforcement Learning Agent

    Args:
        state_size (int): Size of the state space.
        action_size (int): Size of the action space.
        selected_X_train (np.ndarray): Array of training features (used to build model).
        num_actions (int): Number of actions (should equal action_size).
    """

    def __init__(self, state_size, action_size, selected_X_train, num_actions):
        self.state_size = state_size
        self.action_size = action_size
        self.memory = deque(maxlen=2000)
        # discount rate
        self.gamma = 0.95
        # exploration rate
        self.epsilon = 1.0
        self.epsilon_min = 0.01
        self.epsilon_decay = 0.995
        self.learning_rate = 0.001
        self.selected_X_train = selected_X_train
        self.model = self._build_model(selected_X_train)
        self.target_model = self._build_model(selected_X_train)
        self.update_target_model()
        self.num_actions = num_actions
        

    def _build_model(self, selected_X_train):
        """
        Build the Deep Q-Network model.

        Returns:
            model (Sequential): Deep Q-Network model.
        """
        model = Sequential()
        model.add(Dense(32, input_shape=(selected_X_train.shape[1],), activation='relu'))
        model.add(Dense(16, activation='relu'))
        model.add(Dense(self.action_size, activation='linear'))
        model.compile(loss='mse', optimizer=Adam(learning_rate=self.learning_rate))
        return model

    def update_target_model(self):
        """Update the target model weights with the current model weights."""
        self.target_model.set_weights(self.model.get_weights())

    def remember(self, state, action, reward, next_state, done):
        """
        Store the experience in the replay memory.

        Args:
            state (ndarray): Current state.
            action (int): Action taken.
            reward (float): Reward received.
            next_state (ndarray): Next state.
            done (bool): Whether the episode is done.
        """
        self.memory.append((state, action, reward, next_state, done))

    def act(self, state):
        """
        Choose an action given the current state.

        Args:
            state (ndarray): Current state.

        Returns:
            action (int): Chosen action.
        """
        if np.random.rand() <= self.epsilon:
            return np.random.randint(self.action_size)
        if state is None:
            state = np.zeros((1, self.state_size))
        else:
            state = state.reshape(1, self.state_size)
        act_values = self.model.predict(state, verbose=0)
        print("action values predicted through model")
        return np.argmax(act_values[0])

    def replay(self, batch_size):
        """
        Train the model by replaying experiences from the replay memory.

        Args:
            batch_size (int): Size of the minibatch.
        """
        minibatch = random.sample(self.memory, batch_size)
        for state, action, reward, next_state, done in minibatch:
            target_f = self.model.predict(state.reshape(1, self.state_size), verbose=0)
            if not done:
                target = reward + self.gamma * np.amax(
                    self.target_model.predict(next_state.reshape(1, self.state_size), verbose=0)[0])
            else:
                target = reward
            target_f[0][action] = target
            self.model.fit(state.reshape(1, self.state_size), target_f, epochs=1, verbose=0)

        if self.epsilon > self.epsilon_min:
            self.epsilon *= self.epsilon_decay

    def load(self, name):
        """
        Load the model weights from a file.

        Args:
            name (str): Name of the file.
        """
        self.model.load_weights(name)

    def save(self, name):
        """
        Save the model weights to a file.

        Args:
            name (str): Name of the file.
        """
        self.model.save_weights(name)


class DrugDesignEnv:
    """
    Drug Design Environment.

    Args:
        num_features (int): Number of features for each molecule.
        num_actions (int): Number of actions available.
        X_train (np.ndarray): Array of preprocessed SMILES fingerprints for training.
        y_train (np.ndarray): Array of corresponding target fingerprints for training.
    """
    def __init__(self, num_features, num_actions, X_train, y_train,target):
        self.num_features = num_features
        self.num_actions = num_actions
        self.current_state = np.zeros((num_features,))
        self.reward = 0
        # The target vector the agent is trying to match
        self.target = target
        self.max_steps = 10
        self.step_count = 0
        self.generated_smiles = []
        self.X_train = X_train
        self.y_train = y_train
        self.iter=0

    def _get_reward(self):
        """Compute the reward based on the similarity between the current state and the target."""
        similarity = np.dot(self.current_state, self.target)
        return similarity / self.num_actions
        
    def _is_done(self):
        """Check if the maximum number of steps has been reached."""
        self.step_count += 1
        return self.step_count >= self.max_steps

    def get_smiles(self):
        """Return the SMILES string representation of the current state (as a binary string)."""
        binary_string = ''.join([str(int(x)) for x in self.current_state])
        return binary_string

    def step(self, action):
        """
        Execute a step in the environment.
    
        Args:
            action (int): The action taken by the agent.
    
        Returns:
            Tuple[np.ndarray, float, bool]: Next state, reward, and done flag.
        """
        # Ensure the action is within valid range.
        action = max(0, min(action, self.num_actions - 1))

        t=self.target[action]
        c=self.current_state[action]
        self.current_state[action]=t-c
        
        reward = self._get_reward()
        
        self.iter+=1
        done = self._is_done()
        self.generated_smiles.append(action)
        
        return self.current_state, reward, done
    

    def reset(self):
        """Reset the environment."""
        self.current_state = np.zeros((self.num_features,))
        self.step_count = 0
        self.generated_smiles = []
        return self.current_state


def simulate(agent, env, batch_size, max_episodes, X_train, y_train):
    """
    Simulate the training process of the agent in the environment.

    Args:
        agent (DRLAgent): The Deep Reinforcement Learning Agent.
        env (DrugDesignEnv): The Drug Design Environment.
        batch_size (int): Size of the minibatch for replay.
        max_episodes (int): Maximum number of episodes to run.
        X_train (np.ndarray): Training input fingerprints.
        y_train (np.ndarray): Training target fingerprints.

    Returns:
        rewards (list): List of episode rewards.
        generated_smiles (list): List of generated SMILES fingerprints.
    """
    episode = 0
    rewards = []
    generated_smiles = []
    while episode < max_episodes:
        state = env.reset()
        done = False
        episode_reward = 0
        i = np.random.choice(len(X_train), 1, replace=False)[0]
        
        selected_X_train = np.array(X_train[i] )
        while not done:
            action = agent.act(state)
            next_state, reward, done = env.step(action)
            agent.remember(state, action, reward, next_state, done)
            state = next_state
            episode_reward += reward

            if len(agent.memory) > batch_size:
                agent.replay(batch_size)

        

        episode += 1
        agent.update_target_model()
        rewards.append(episode_reward)
        generated_smiles.append(selected_X_train)

    return rewards, generated_smiles
    
def calculate_molecular_properties(smiles):
    """
    Calculate molecular properties of a compound given its SMILES string

    Args:
        smiles (str): SMILES string

    Returns:
        properties (dict): Dictionary of molecular properties
    """
    molecule = Chem.MolFromSmiles(smiles)
    properties = {}

    if molecule is not None:
        properties['Molecular Weight'] = Descriptors.MolWt(molecule)
        properties['LogP'] = Descriptors.MolLogP(molecule)
        properties['H-Bond Donor Count'] = Descriptors.NumHDonors(molecule)
        properties['H-Bond Acceptor Count'] = Descriptors.NumHAcceptors(molecule)

    return properties


def smiles_to_fp_array(smiles):
    """
    Convert a SMILES string to a fingerprint array.

    Args:
        smiles (str): SMILES string.

    Returns:
        fp_array (ndarray): Fingerprint array.
    """
    mol = Chem.MolFromSmiles(smiles)
    fp = AllChem.GetMorganFingerprintAsBitVect(mol, 2, nBits=2048)
    fp_array = np.array(list(fp.ToBitString())).astype(int)
    return fp_array


def prepare_data(df):
    # Create a sample DataFrame with SMILES strings.
    
    
    
    smiles = df['SMILES'].tolist()

    # Split the data into training and testing sets.
    X_train, y_train = train_test_split(smiles, test_size=0.2, random_state=42)

    num_train_samples = min(len(X_train), len(y_train))
    selected_indices = random.sample(range(num_train_samples), num_train_samples)

    X_train = [X_train[i] for i in selected_indices]
    y_train = [y_train[i] for i in selected_indices]

    selected_X_train = {}
    for s in X_train:
        try:
            properties = calculate_molecular_properties(s)
            selected_X_train[tuple(properties.values())]=s
        except Exception as e:
            print(f"Error conerting SMILES into mol descriptors: {s} - {e}")

    

    selected_y_train = {}
    for s in y_train:
        try:
            properties = calculate_molecular_properties(s)
            selected_y_train[tuple(properties.values())]=s
        except Exception as e:
            print(f"Error conerting SMILES into mol descriptors: {s} - {e}")

    

    return selected_X_train, selected_y_train, smiles
def dice_coef(y_true, y_pred, smooth=1):
    y_true_f = K.flatten(y_true)
    y_pred_f = K.flatten(y_pred)
    intersection = K.sum(y_true_f * y_pred_f)
    return (2. * intersection + smooth) / (K.sum(y_true_f) + K.sum(y_pred_f) + smooth)

def dice_loss(y_true, y_pred):
    return 1 - dice_coef(y_true, y_pred)

# Paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")
OUTPUT_FOLDER = os.path.join(BASE_DIR, "../frontend/public")
MODEL_PATHS = {
    "brain": os.path.join(BASE_DIR, "models", "brainmodel.keras"),
    "lung": os.path.join(BASE_DIR, "models", "lungmodel.keras")
}

# os.makedirs(UPLOAD_FOLDER, exist_ok=True)
# os.makedirs(OUTPUT_FOLDER, exist_ok=True)

# Load model function
def load_model(model_type: str):
    model_path = MODEL_PATHS.get(model_type)
    if not model_path or not os.path.exists(model_path):
        return None, f"Model file not found: {model_path}"

    try:
        model = tf.keras.models.load_model(model_path, custom_objects={"dice_loss": dice_loss, "dice_coef": dice_coef})
        return model, None
    except Exception as e:
        return None, f"Failed to load model: {e}"

# Process image function
async def process_image(file: UploadFile, model):
    try:
        contents = await file.read()
        nparr = np.frombuffer(contents, np.uint8)
        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if image is None:
            return None, f"Unable to read image: {file.filename}"

        image = cv2.resize(image, (256, 256)) / 255.0
        patches = patchify(image, (16, 16, 3), 16).reshape(1, -1, 16 * 16 * 3)

        pred = model.predict(patches, verbose=0)[0]
        pred_mask = np.where(pred > 0.5, 255, 0).astype(np.uint8)  # Binary mask (0 or 255)
        pred_mask_resized = pred_mask.reshape((256, 256))

        # Create a color mask (e.g., red overlay)
        color_mask = np.zeros_like(image, dtype=np.uint8)
        color_mask[:, :, 0] = pred_mask_resized  # Red channel

        # Overlay the color mask on the original image (optional, for visualization)
        overlay = cv2.addWeighted(image.astype(np.float32), 0.7, color_mask.astype(np.float32) / 255.0, 0.3, 0)
        overlay_bgr = (overlay * 255).astype(np.uint8)

        # Save the mask (you might want to save the overlay instead or both)
        mask_filename = f"mask_{uuid.uuid4().hex}_{file.filename}"
        mask_output_path = os.path.join(OUTPUT_FOLDER, mask_filename)
        print("/" + mask_filename)
        if cv2.imwrite(mask_output_path, pred_mask_resized):
            return "/" + mask_filename, True # Return path relative to public folder

        return None, "Failed to save prediction mask"

    except Exception as e:
        return None, f"Error processing image: {e}"

# --- FastAPI Integration ---

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Annotated
from fastapi.middleware.cors import CORSMiddleware
import joblib
from pathlib import Path
import os

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust origins as per your requirement
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load pre-trained ML model (if needed for other endpoints)
# Global variables for the simulation
num_features = 4
num_actions = 4  
state_size = 4
df=pd.read_csv("final.csv")
class InputData(BaseModel):
    SMILES: str

@app.post("/predict/")
def predict(data: InputData):
    """
    Endpoint to run the simulation using the input SMILES string.
    The SMILES string (provided as y_train) is processed to compute its molecular properties.
    The environment target is updated based on these properties.
    """
    user_smiles = data.SMILES
    user_smiles=user_smiles.strip()
    print(user_smiles)
    properties = calculate_molecular_properties(user_smiles)
    selected_X_train, selected_y_train, smiles_list = prepare_data(df)
    num_features = 4
    # For consistency, set the number of actions equal to the fingerprint size.
    num_actions = 4  
    state_size = 4
    
    # Create the environment and the agent.
    
    
    if not properties:
        raise HTTPException(status_code=400, detail="Invalid SMILES string provided.")
    target_properties = np.array(list(properties.values()))
    
    env = DrugDesignEnv(num_features, num_actions, np.array(list(selected_X_train.keys())), np.array(list(selected_y_train.keys())),target_properties)
    agent = DRLAgent(state_size, num_actions, np.array(list(selected_X_train.keys())), num_actions)
    
    # For this demo, we run a single episode simulation.
    rewards, generated_smiles = simulate(agent, env, batch_size=2, max_episodes=5,
                                         X_train=np.array(list(selected_X_train.keys())),
                                         y_train=np.array(list(selected_y_train.keys())))
    
    # Process simulation results: Find the top 5 indices by reward.
    top_5_indices = np.argsort(rewards)[-5:][::-1]
    top_5_indices = list(top_5_indices)

    # Extract keys from generated_smiles for these top indices.
    keys = [tuple(arr) for arr in [generated_smiles[i] for i in top_5_indices]]
    r = [rewards[i] for i in top_5_indices]  

    # Build a list of dictionaries to return.
    results = []
    for key, cr in zip(keys, r):  
        if key in selected_X_train:
            smile = selected_X_train[key]
            x = df[df["SMILES"] == smile].fillna(0)
            pIC50_val = x["pIC50"].iloc[0]
            if pIC50_val >= 6:
                status = "Active"
            elif pIC50_val < 5:
                status = "Inactive"
            else:
                status = "Intermediate"
            results.append({
                "SMILES": smile,
                "Reward": cr,
                "pIC50": pIC50_val,
                "Status": status
            })
        else:
            results.append({
                "Key": key,
                "Error": "Key not found in dictionary."
            })
    print(results)
    # Return the simulation output along with the processed top 5 results.
    return {
        "top_results": results
    }
@app.post("/predict/reinforcement")
def predict(data: InputData):
    """
    Endpoint to run the simulation using the input SMILES string.
    The SMILES string (provided as y_train) is processed to compute its molecular properties.
    The environment target is updated based on these properties.
    """
    user_smile = data.SMILES
    user_smile=user_smile.strip()
    user_smile='<'+user_smile
    print(user_smile)
    count =0
    results=[]

    while (count<5):
        smile=my_generator.evaluate(gen_data,prime_str=user_smile)
        print('Genarted molecules ',count)
        try:
            mol = Chem.MolFromSmiles(smile[1:-1])
            if mol and smile[1:-1] not in results: 
                results.append(smile[1:-1])
                count +=1
        except Exception as e:
            print(f"Error validating SMILES: {smile} - {e}")
        
    


    
    
    # Return the simulation output along with the processed top 5 results.
    return {
        "top_results": results
    }
@app.post("/predict/segmentation")
async def predict_segmentation(
    image_file: UploadFile = File(...),
    model_type: str = Form(...)
):
    try:
        print(f"Received model_type: {model_type}")
        print(f"Received image_file: {image_file.filename}, {image_file.content_type}")

        model, error = load_model(model_type)
        if error:
            raise HTTPException(status_code=500, detail=error)
        if not model:
            raise HTTPException(status_code=404, detail=f"Model '{model_type}' not found.")

        mask_path, error_process = await process_image(image_file, model)
        if error_process  :
            return {"success": True, "mask_path": mask_path}
        
        if error_process!=True:
            raise HTTPException(status_code=500, detail=error_process)
        if not mask_path:
            raise HTTPException(status_code=500, detail="Failed to process and save the prediction mask.")

        

    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {e}")
# For running with: uvicorn filename:app --reload
if __name__ == '__main__':
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)