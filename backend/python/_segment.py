from flask import Flask, request, send_file, jsonify, render_template
import cv2
import numpy as np
import tensorflow as tf
from io import BytesIO
import os
import nibabel as nib
import tempfile
import shutil
from keras.saving import register_keras_serializable
from patchify import patchify
from flask_cors import CORS
import logging

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Suppress TensorFlow logging
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '2'  # Suppress INFO and WARNING logs
tf.get_logger().setLevel('ERROR')  # Suppress TensorFlow internal logs

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Register custom loss and metric functions
@register_keras_serializable()
def dice_loss(y_true, y_pred):
    smooth = 1.0
    y_true_f = tf.keras.backend.flatten(y_true)
    y_pred_f = tf.keras.backend.flatten(y_pred)
    intersection = tf.keras.backend.sum(y_true_f * y_pred_f)
    return 1 - (2.0 * intersection + smooth) / (tf.keras.backend.sum(y_true_f) + tf.keras.backend.sum(y_pred_f) + smooth)

@register_keras_serializable()
def dice_coef(y_true, y_pred):
    smooth = 1.0
    y_true_f = tf.keras.backend.flatten(y_true)
    y_pred_f = tf.keras.backend.flatten(y_pred)
    intersection = tf.keras.backend.sum(y_true_f * y_pred_f)
    return (2.0 * intersection + smooth) / (tf.keras.backend.sum(y_true_f) + tf.keras.backend.sum(y_pred_f) + smooth)

# Load the brain tumor model
BRAIN_MODEL_PATH = "/Users/akhil/Desktop/sn/backend/python/model.keras"
try:
    logger.info("Loading brain tumor model...")
    brain_model = tf.keras.models.load_model(BRAIN_MODEL_PATH, custom_objects={'dice_loss': dice_loss, 'dice_coef': dice_coef})
    logger.info("Brain tumor model loaded successfully.")
except Exception as e:
    logger.error(f"Error loading brain tumor model: {e}")
    exit(1)

# Load the lung tumor model
LUNG_MODEL_PATH = "/Users/akhil/Desktop/sn/backend/python/model (4).keras"
try:
    logger.info("Loading lung tumor model...")
    lung_model = tf.keras.models.load_model(LUNG_MODEL_PATH, custom_objects={'dice_loss': dice_loss, 'dice_coef': dice_coef})
    logger.info("Lung tumor model loaded successfully.")
except Exception as e:
    logger.error(f"Error loading lung tumor model: {e}")
    exit(1)

# Configuration
cf = {
    "image_size": 256,
    "num_channels": 3,
    "patch_size": 16,
    "num_patches": (256 // 16) * (256 // 16),  # = 256 patches (16x16 grid)
    "flat_patches_shape": (256, 16 * 16 * 3)  # (256 patches, 768 features each)
}

# Setup paths for 3D lung processing
UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'Uploads')
SLICE_FOLDER = os.path.join(UPLOAD_FOLDER, "slices")
OUTPUT_MASK_FOLDER = os.path.join(UPLOAD_FOLDER, "output_masks")
PREDICTED_NII_PATH = os.path.join(UPLOAD_FOLDER, "3d_predictions")

# Ensure necessary directories exist with proper permissions
def setup_directories():
    for folder in [UPLOAD_FOLDER, SLICE_FOLDER, OUTPUT_MASK_FOLDER, PREDICTED_NII_PATH]:
        try:
            os.makedirs(folder, exist_ok=True)
            os.chmod(folder, 0o775)  # rwxrwxr-x permissions
            logger.info(f"Directory {folder} ready.")
        except PermissionError as e:
            logger.error(f"Permission denied when setting up {folder}: {e}")
            raise Exception(f"Cannot setup directory {folder}. Check permissions.")
        except Exception as e:
            logger.error(f"Error setting up {folder}: {e}")
            raise Exception(f"Failed to setup directory {folder}.")

try:
    setup_directories()
except Exception as e:
    logger.error(f"Directory setup failed: {e}")
    exit(1)

def preprocess_image(image):
    """Preprocess the image for model input."""
    logger.info("Preprocessing image...")
    image = cv2.resize(image, (cf["image_size"], cf["image_size"]))
    if len(image.shape) == 2:
        image = np.stack([image] * 3, axis=-1)
    if image.max() > 1:
        image = image / 255.0
    return image

def patchify_image(image):
    """Create patches from the image."""
    logger.info("Patchifying image...")
    patch_shape = (cf["patch_size"], cf["patch_size"], cf["num_channels"])
    patches = patchify(image, patch_shape, cf["patch_size"])
    patches = patches.reshape(cf["num_patches"], cf["patch_size"] * cf["patch_size"] * cf["num_channels"])
    patches = patches.astype(np.float32)
    patches = np.expand_dims(patches, axis=0)  # Add batch dimension (1, 256, 768)
    return patches

@app.route('/api/segment', methods=['POST'])
def segment():
    try:
        if 'image' not in request.files:
            return jsonify({"error": "No file uploaded"}), 400

        file = request.files['image']
        image = cv2.imdecode(np.frombuffer(file.read(), np.uint8), cv2.IMREAD_COLOR)

        processed_image = preprocess_image(image)
        patches = patchify_image(processed_image)

        logger.info("Predicting segmentation mask...")
        prediction = brain_model.predict(patches, verbose=0)
        
        if prediction.shape[-1] == 1:  # Single-channel output
            prediction = prediction[0,:,:,0]  # Remove batch dim, keep 256x256
        else:  # Multi-channel output
            prediction = prediction[0,:,:,1]  # Assuming class 1 is tumor

        logger.info(f"Prediction shape: {prediction.shape}")
        
        prediction = (prediction > 0.5).astype(np.uint8)
        original_height, original_width = image.shape[:2]
        if prediction.shape != (original_height, original_width):
            prediction = cv2.resize(prediction, (original_width, original_height))

        red_mask = np.zeros_like(image)
        red_mask[prediction == 1] = [0, 0, 255]  # BGR red
        
        merged_image = cv2.addWeighted(image, 0.7, red_mask, 0.3, 0)

        _, buffer = cv2.imencode('.png', merged_image)
        return send_file(BytesIO(buffer), mimetype='image/png')

    except Exception as e:
        logger.error(f"Error during segmentation: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/segment_lung_npy', methods=['POST'])
def segment_lung_npy():
    try:
        if 'npy' not in request.files:
            return jsonify({"error": "No file uploaded"}), 400

        file = request.files['npy']
        data = np.load(file)

        logger.info(f"Input data shape: {data.shape}")
        image = preprocess_image(data)

        logger.info(f"Preprocessed image shape: {image.shape}, dtype: {image.dtype}")
        patches = patchify_image(image)

        logger.info("Predicting segmentation mask...")
        prediction = lung_model.predict(patches, verbose=0)[0]
        prediction = np.squeeze(prediction)
        prediction = (prediction > 0.5).astype(np.uint8)

        logger.info(f"Prediction shape: {prediction.shape}, dtype: {prediction.dtype}")
        red_mask = np.zeros((image.shape[0], image.shape[1], 3), dtype=np.uint8)
        red_mask[prediction == 1] = [0, 0, 255]

        image_uint8 = (image * 255).astype(np.uint8)
        logger.info(f"Image uint8 shape: {image_uint8.shape}, dtype: {image_uint8.dtype}")
        logger.info(f"Red mask shape: {red_mask.shape}, dtype: {red_mask.dtype}")

        merged_image = cv2.addWeighted(image_uint8, 0.7, red_mask, 0.3, 0)
        _, buffer = cv2.imencode('.png', merged_image)
        io_buf = BytesIO(buffer)

        return send_file(io_buf, mimetype='image/png')
    except Exception as e:
        logger.error(f"Error during lung tumor segmentation: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/process_npy', methods=['POST'])
def process_npy():
    try:
        if 'npy' not in request.files:
            return jsonify({"error": "No file uploaded"}), 400

        file = request.files['npy']
        data = np.load(file)

        logger.info(f"Input data shape: {data.shape}, dtype: {data.dtype}")
        if data.size == 0:
            return jsonify({"error": "The .npy file is empty"}), 400
        if np.isnan(data).any() or np.isinf(data).any():
            return jsonify({"error": "The .npy file contains NaN or Inf values"}), 400

        if data.dtype == np.float16:
            data = data.astype(np.float32)

        normalized_data = cv2.normalize(data, None, 0, 255, cv2.NORM_MINMAX)
        normalized_data = normalized_data.astype(np.uint8)

        if len(normalized_data.shape) == 2:
            normalized_data = cv2.cvtColor(normalized_data, cv2.COLOR_GRAY2BGR)

        _, buffer = cv2.imencode('.png', normalized_data)
        io_buf = BytesIO(buffer)

        return send_file(io_buf, mimetype='image/png')
    except Exception as e:
        logger.error(f"Error processing .npy file: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/segment_lung_video', methods=['POST'])
def segment_lung_video():
    try:
        if 'video' not in request.files:
            return jsonify({"error": "No file uploaded"}), 400

        file = request.files['video']
        video_path = tempfile.mktemp(suffix=".mp4")
        file.save(video_path)

        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            return jsonify({"error": "Failed to open video file"}), 400

        frame_width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        frame_height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        fps = int(cap.get(cv2.CAP_PROP_FPS))
        fourcc = cv2.VideoWriter_fourcc(*'H264')

        output_video_path = tempfile.mktemp(suffix=".mp4")
        out = cv2.VideoWriter(output_video_path, fourcc, fps, (frame_width, frame_height))

        batch_size = 16
        frame_batch = []

        while True:
            ret, frame = cap.read()
            if not ret:
                break

            processed_frame = preprocess_image(frame)
            frame_batch.append((frame, processed_frame))

            if len(frame_batch) == batch_size:
                processed_frames = [processed_frame for _, processed_frame in frame_batch]
                patches = np.array([patchify_image(frame) for frame in processed_frames])
                patches = np.concatenate(patches, axis=0)

                predictions = lung_model.predict(patches, verbose=0)

                for i, (original_frame, _) in enumerate(frame_batch):
                    prediction = np.squeeze(predictions[i])
                    prediction = (prediction > 0.5).astype(np.uint8)
                    red_mask = np.zeros((frame_height, frame_width, 3), dtype=np.uint8)
                    red_mask[prediction == 1] = [0, 0, 255]
                    merged_frame = cv2.addWeighted(original_frame, 0.7, red_mask, 0.3, 0)
                    out.write(merged_frame)

                frame_batch = []

        if frame_batch:
            processed_frames = [processed_frame for _, processed_frame in frame_batch]
            patches = np.array([patchify_image(frame) for frame in processed_frames])
            patches = np.concatenate(patches, axis=0)
            predictions = lung_model.predict(patches, verbose=0)

            for i, (original_frame, _) in enumerate(frame_batch):
                prediction = np.squeeze(predictions[i])
                prediction = (prediction > 0.5).astype(np.uint8)
                red_mask = np.zeros((frame_height, frame_width, 3), dtype=np.uint8)
                red_mask[prediction == 1] = [0, 0, 255]
                merged_frame = cv2.addWeighted(original_frame, 0.7, red_mask, 0.3, 0)
                out.write(merged_frame)

        cap.release()
        out.release()

        return send_file(output_video_path, mimetype='video/mp4')
    except Exception as e:
        logger.error(f"Error during lung tumor video segmentation: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/segment_lung_3d', methods=['POST'])
def segment_lung_3d():
    try:
        if 'file' not in request.files:
            return jsonify({"error": "No file uploaded"}), 400

        file = request.files['file']
        filename = file.filename.lower()

        temp_file_path = tempfile.mktemp(suffix='.nii.gz' if filename.endswith('.nii.gz') else '.npy')
        file.save(temp_file_path)

        if filename.endswith('.nii.gz'):
            nii_img = nib.load(temp_file_path)
            data = nii_img.get_fdata()
        elif filename.endswith('.npy'):
            data = np.load(temp_file_path)
        else:
            return jsonify({"error": "Unsupported file format. Use .nii.gz or .npy"}), 400

        logger.info(f"Loaded 3D data with shape: {data.shape}")

        depth = data.shape[0]
        for i in range(depth):
            slice_img = data[i, :, :]
            slice_img = np.clip(slice_img, 0, 255).astype(np.uint8)
            slice_resized = cv2.resize(slice_img, (512, 512), interpolation=cv2.INTER_AREA)
            slice_rgb = cv2.cvtColor(slice_resized, cv2.COLOR_GRAY2BGR)
            slice_path = os.path.join(SLICE_FOLDER, f"slice_{i:03d}.png")
            cv2.imwrite(slice_path, slice_rgb)

        image_files = sorted(os.listdir(SLICE_FOLDER))

        for image_name in image_files:
            input_image_path = os.path.join(SLICE_FOLDER, image_name)
            image = cv2.imread(input_image_path, cv2.IMREAD_COLOR)
            if image is None:
                continue

            processed_image = preprocess_image(image)
            patches = patchify_image(processed_image)

            prediction = lung_model.predict(patches, verbose=0)[0]
            prediction = np.squeeze(prediction)
            prediction = (prediction > 0.5).astype(np.uint8)

            mask_resized = cv2.resize(prediction, (cf["image_size"], cf["image_size"]), interpolation=cv2.INTER_NEAREST)
            _, mask_thresh = cv2.threshold(mask_resized, 127, 255, cv2.THRESH_BINARY)
            output_mask_path = os.path.join(OUTPUT_MASK_FOLDER, f"mask_{image_name}")
            cv2.imwrite(output_mask_path, mask_thresh)

        mask_files = sorted(os.listdir(OUTPUT_MASK_FOLDER), key=lambda x: int(''.join(filter(str.isdigit, x))))
        mask_slices = []

        for fname in mask_files:
            path = os.path.join(OUTPUT_MASK_FOLDER, fname)
            img = cv2.imread(path, cv2.IMREAD_GRAYSCALE)
            if img is None:
                continue
            resized = cv2.resize(img, (512, 512), interpolation=cv2.INTER_NEAREST)
            mask_slices.append(resized)

        if not mask_slices:
            return jsonify({"error": "No masks were generated"}), 500

        predicted_volume = np.stack(mask_slices, axis=0)
        predicted_filename = "output.nii.gz"
        predicted_nii_path = os.path.join(PREDICTED_NII_PATH, predicted_filename)

        input_filename = "input.nii.gz"
        input_nii_path = os.path.join(UPLOAD_FOLDER, input_filename)
        nii_input = nib.Nifti1Image(data, affine=np.eye(4))
        nib.save(nii_input, input_nii_path)

        nii_pred = nib.Nifti1Image(predicted_volume, affine=np.eye(4))
        os.makedirs(os.path.dirname(predicted_nii_path), exist_ok=True)
        nib.save(nii_pred, predicted_nii_path)

        return jsonify({
            "success": True,
            "inputPath": input_nii_path,
            "predictedPath": predicted_nii_path
        })

    except Exception as e:
        logger.error(f"Error during 3D lung segmentation: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/papaya', methods=['GET'])
def papaya_viewer():
    try:
        input_path = os.path.join(UPLOAD_FOLDER, "input.nii.gz")
        predicted_path = os.path.join(PREDICTED_NII_PATH, "output.nii.gz")

        if not os.path.exists(input_path) or not os.path.exists(predicted_path):
            return jsonify({"error": "Input or predicted .nii.gz file not found"}), 404

        input_rel_path = os.path.relpath(input_path, start=os.path.dirname(os.path.abspath(__file__)))
        predicted_rel_path = os.path.relpath(predicted_path, start=os.path.dirname(os.path.abspath(__file__)))

        return render_template("papaya.html", input_path=input_rel_path, predicted_path=predicted_rel_path)

    except Exception as e:
        logger.error(f"Error rendering Papaya viewer: {e}")
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5007, debug=False)