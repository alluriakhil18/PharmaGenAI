from fastapi import FastAPI, UploadFile, File, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from fastapi.responses import RedirectResponse, JSONResponse
import os
import uuid
import shutil
import cv2
import re
import numpy as np
import nibabel as nib
from pathlib import Path
import tensorflow as tf
from patchify import patchify
import logging

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
)
logger = logging.getLogger(__name__)

app = FastAPI()

# Updated CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Explicitly allow frontend origin
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

# Custom Exception Handler to Ensure CORS Headers in Errors
@app.exception_handler(Exception)
async def custom_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception: {str(exc)}")
    return JSONResponse(
        status_code=500,
        content={"success": False, "error": f"Internal server error: {str(exc)}"},
        headers={
            "Access-Control-Allow-Origin": "http://localhost:3000",
            "Access-Control-Allow-Credentials": "true",
            "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type,Authorization"
        }
    )

# Define directories
BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
UPLOAD_FOLDER = BASE_DIR / "temp_nii_uploads"
SLICES_FOLDER = BASE_DIR / "temp_nii_slices"
OUTPUT_MASKS_FOLDER = BASE_DIR / "temp_nii_masks"
ORIGINAL_NII_FOLDER = STATIC_DIR / "original_nii"
PREDICTED_NII_FOLDER = STATIC_DIR / "predicted_nii"
MASK_IMAGES_FOLDER = STATIC_DIR / "mask_images"

# Create directories with proper permissions
for folder in [STATIC_DIR, UPLOAD_FOLDER, SLICES_FOLDER, OUTPUT_MASKS_FOLDER, 
               ORIGINAL_NII_FOLDER, PREDICTED_NII_FOLDER, MASK_IMAGES_FOLDER]:
    folder.mkdir(parents=True, exist_ok=True)
    os.chmod(folder, 0o777)  # Ensure write permissions

# Mount static files
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")
app.mount("/viewer-static", StaticFiles(directory=str(STATIC_DIR)), name="viewer-static")

# Setup templates
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))

# Model configuration
MODEL_PATHS = {
    "lung": str(BASE_DIR / "model (4).keras")
}

# Configuration dictionary
cf = {
    "image_size": 256,
    "patch_size": 16,
    "num_channels": 3,
    "flattened_patch_dim": 16 * 16 * 3,
}

def dice_coef(y_true, y_pred, smooth=1):
    y_true_f = tf.keras.backend.flatten(y_true)
    y_pred_f = tf.keras.backend.flatten(y_pred)
    intersection = tf.keras.backend.sum(y_true_f * y_pred_f)
    return (2. * intersection + smooth) / (tf.keras.backend.sum(y_true_f) + tf.keras.backend.sum(y_pred_f) + smooth)

def dice_loss(y_true, y_pred):
    return 1 - dice_coef(y_true, y_pred)

def load_model(model_type: str):
    model_path = MODEL_PATHS.get(model_type)
    if not model_path or not os.path.exists(model_path):
        logger.error(f"Model file not found: {model_path}")
        return None, f"Model file not found: {model_path}"

    try:
        logger.info(f"Loading model from: {model_path}")
        model = tf.keras.models.load_model(model_path, 
                                         custom_objects={"dice_loss": dice_loss, "dice_coef": dice_coef})
        logger.info("Model loaded successfully")
        return model, None
    except Exception as e:
        logger.error(f"Failed to load model: {e}")
        return None, f"Failed to load model: {e}"

@app.get("/")
async def root():
    return {"message": "Medical Imaging API is running"}

@app.get("/viewer")
async def get_viewer(request: Request, original: str, predicted: str = None):
    logger.info(f"Rendering viewer with original={original}, predicted={predicted}")
    base_url = str(request.base_url).rstrip('/')
    file1_path = original if original.startswith('http') else f"{base_url}/static/{original.lstrip('/')}"
    file2_path = predicted if predicted and predicted.startswith('http') else f"{base_url}/static/{predicted.lstrip('/')}" if predicted else file1_path
    logger.info(f"file1_path: {file1_path}, file2_path: {file2_path}")
    return templates.TemplateResponse("index1.html", {
        "request": request,
        "file1_path": file1_path,
        "file2_path": file2_path
    })

@app.post("/api/upload_nii")
async def upload_nii_file(file: UploadFile = File(...)):
    # Fixed file format validation
    if not file.filename.lower().endswith(('.nii', '.nii.gz')):
        logger.warning(f"Invalid file format: {file.filename}")
        raise HTTPException(status_code=400, detail="File must be a .nii or .nii.gz file")

    logger.info(f"Processing NIfTI file: {file.filename}")
    model_type = "lung"
    model, error = load_model(model_type)
    if error:
        logger.error(f"Model error: {error}")
        raise HTTPException(status_code=500, detail=error)

    try:
        # Generate unique filenames
        input_filename = f"uploaded_{uuid.uuid4().hex}_{file.filename}"
        input_nii_path = UPLOAD_FOLDER / input_filename
        predicted_nii_filename = f"predicted_{uuid.uuid4().hex}_{file.filename}"
        predicted_nii_path = PREDICTED_NII_FOLDER / predicted_nii_filename
        original_filename_moved = f"original_{uuid.uuid4().hex}_{file.filename}"
        original_file_path_moved = ORIGINAL_NII_FOLDER / original_filename_moved

        # Clean temporary directories
        logger.info("Cleaning temporary directories")
        shutil.rmtree(SLICES_FOLDER, ignore_errors=True)
        SLICES_FOLDER.mkdir(exist_ok=True)
        os.chmod(SLICES_FOLDER, 0o777)
        shutil.rmtree(OUTPUT_MASKS_FOLDER, ignore_errors=True)
        OUTPUT_MASKS_FOLDER.mkdir(exist_ok=True)
        os.chmod(OUTPUT_MASKS_FOLDER, 0o777)

        # Save uploaded file
        logger.info(f"Saving uploaded file to {input_nii_path}")
        with open(input_nii_path, "wb") as f:
            contents = await file.read()
            f.write(contents)
        os.chmod(input_nii_path, 0o666)  # Ensure file is readable/writable

        # Process NIfTI file
        logger.info("Loading NIfTI data")
        nii_img = nib.load(str(input_nii_path))
        nii_data = nii_img.get_fdata()
        logger.info(f"NIfTI data shape: {nii_data.shape}")
        depth = nii_data.shape[0]

        # Create slices
        logger.info("Creating slices from NIfTI data")
        for i in range(depth):
            slice_img = nii_data[i, :, :]
            slice_img = np.clip(slice_img, 0, 255).astype(np.uint8)
            slice_resized = cv2.resize(slice_img, (512, 512), interpolation=cv2.INTER_AREA)
            slice_rgb = cv2.cvtColor(slice_resized, cv2.COLOR_GRAY2BGR)
            slice_path = SLICES_FOLDER / f"slice_{i:03d}.png"
            logger.info(f"Saving slice: {slice_path}")
            if not cv2.imwrite(str(slice_path), slice_rgb):
                logger.error(f"Failed to save slice: {slice_path}")
                raise HTTPException(status_code=500, detail=f"Failed to save slice: {slice_path}")

        # Predict masks
        logger.info("Predicting masks for slices")
        image_files = sorted([f for f in os.listdir(str(SLICES_FOLDER)) if f.endswith('.png')])
        if not image_files:
            logger.error("No slice images were created")
            raise HTTPException(status_code=500, detail="No slice images were created")
            
        for image_name in image_files:
            input_image_path = SLICES_FOLDER / image_name
            logger.info(f"Processing image: {input_image_path}")
            image = cv2.imread(str(input_image_path), cv2.IMREAD_COLOR)
            if image is None:
                logger.warning(f"Could not read image: {input_image_path}")
                continue

            resized = cv2.resize(image, (cf["image_size"], cf["image_size"]), interpolation=cv2.INTER_LANCZOS4)
            norm = resized / 255.0
            patches = patchify(norm, (cf["patch_size"], cf["patch_size"], cf["num_channels"]), cf["patch_size"])
            patches = patches.reshape(-1, cf["flattened_patch_dim"])
            patches = np.expand_dims(patches, axis=0)
            logger.info(f"Predicting for image: {image_name}")
            pred = model.predict(patches, verbose=0)[0]
            pred = (pred * 255).astype(np.uint8)
            if len(pred.shape) == 3 and pred.shape[-1] > 1:
                pred = cv2.cvtColor(pred, cv2.COLOR_BGR2GRAY)
            mask_resized = cv2.resize(pred, (512, 512), interpolation=cv2.INTER_NEAREST)
            _, mask_thresh = cv2.threshold(mask_resized, 127, 255, cv2.THRESH_BINARY)
            slice_match = re.search(r"slice_(\d+)", image_name)
            slice_index = int(slice_match.group(1)) if slice_match else 0
            output_mask_path = OUTPUT_MASKS_FOLDER / f"mask_{slice_index:03d}.png"
            logger.info(f"Saving mask: {output_mask_path}")
            if not cv2.imwrite(str(output_mask_path), mask_thresh):
                logger.error(f"Failed to save mask: {output_mask_path}")
                raise HTTPException(status_code=500, detail=f"Failed to save mask: {output_mask_path}")

        # Reconstruct NIfTI from masks
        logger.info("Reconstructing NIfTI from masks")
        def extract_index(filename):
            match = re.search(r'mask_(\d+)', filename)
            return int(match.group(1)) if match else -1

        mask_files = sorted(
            [f for f in os.listdir(str(OUTPUT_MASKS_FOLDER)) if f.startswith('mask_')],
            key=extract_index
        )
        
        if not mask_files:
            logger.error("No masks were generated")
            raise HTTPException(status_code=500, detail="No masks were generated")

        mask_slices = []
        for fname in mask_files:
            path = OUTPUT_MASKS_FOLDER / fname
            logger.info(f"Reading mask: {path}")
            img = cv2.imread(str(path), cv2.IMREAD_GRAYSCALE)
            if img is None:
                logger.warning(f"Could not read mask: {path}")
                continue
            mask_slices.append(img)

        if not mask_slices:
            logger.error("No valid mask slices were found")
            raise HTTPException(status_code=500, detail="No valid mask slices were found")

        predicted_volume = np.stack(mask_slices, axis=0)
        logger.info(f"Predicted volume shape: {predicted_volume.shape}")
        nii_pred = nib.Nifti1Image(predicted_volume, affine=nii_img.affine)
        logger.info(f"Saving predicted NIfTI to {predicted_nii_path}")
        nib.save(nii_pred, predicted_nii_path)
        os.chmod(predicted_nii_path, 0o666)  # Ensure file is readable
        
        # Move original to public folder
        logger.info(f"Copying original NIfTI to {original_file_path_moved}")
        shutil.copy(str(input_nii_path), str(original_file_path_moved))
        os.chmod(original_file_path_moved, 0o666)  # Ensure file is readable
        
        # Return absolute paths
        base_url = "http://localhost:7001"
        response_data = {
            "success": True,
            "original_path": f"{base_url}/static/original_nii/{original_filename_moved}",
            "predicted_path": f"{base_url}/static/predicted_nii/{predicted_nii_filename}"
        }
        logger.info(f"Returning response: {response_data}")
        return JSONResponse(content=response_data)

    except Exception as e:
        logger.error(f"Error processing file: {str(e)}")
        return JSONResponse(
            status_code=500,
            content={"success": False, "error": f"Error processing file: {str(e)}"},
            headers={
                "Access-Control-Allow-Origin": "http://localhost:3000",
                "Access-Control-Allow-Credentials": "true",
                "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
                "Access-Control-Allow-Headers": "Content-Type,Authorization"
            }
        )
    finally:
        # Clean up temporary files
        logger.info("Cleaning up temporary files")
        if os.path.exists(str(SLICES_FOLDER)):
            shutil.rmtree(str(SLICES_FOLDER), ignore_errors=True)
        if os.path.exists(str(OUTPUT_MASKS_FOLDER)):
            shutil.rmtree(str(OUTPUT_MASKS_FOLDER), ignore_errors=True)

@app.post("/api/upload_image")
async def upload_image(file: UploadFile = File(...), model_type: str = "lung"):
    logger.info(f"Processing image: {file.filename}, model_type: {model_type}")
    model, error = load_model(model_type)
    if error:
        logger.error(f"Model error: {error}")
        return JSONResponse(
            status_code=500,
            content={"success": False, "error": error},
            headers={
                "Access-Control-Allow-Origin": "http://localhost:3000",
                "Access-Control-Allow-Credentials": "true",
                "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
                "Access-Control-Allow-Headers": "Content-Type,Authorization"
            }
        )

    try:
        contents = await file.read()
        nparr = np.frombuffer(contents, np.uint8)
        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if image is None:
            logger.error(f"Unable to read image: {file.filename}")
            return JSONResponse(
                status_code=400,
                content={"success": False, "error": f"Unable to read image: {file.filename}"},
                headers={
                    "Access-Control-Allow-Origin": "http://localhost:3000",
                    "Access-Control-Allow-Credentials": "true",
                    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
                    "Access-Control-Allow-Headers": "Content-Type,Authorization"
                }
            )

        logger.info("Resizing and normalizing image")
        image = cv2.resize(image, (256, 256)) / 255.0
        patches = patchify(image, (16, 16, 3), 16).reshape(1, -1, 16 * 16 * 3)

        logger.info("Predicting mask")
        pred = model.predict(patches, verbose=0)[0]
        pred_mask = np.where(pred > 0.5, 255, 0).astype(np.uint8)
        pred_mask_resized = cv2.resize(pred_mask, (256, 256), interpolation=cv2.INTER_NEAREST)

        # Save the original image
        original_filename = f"original_{uuid.uuid4().hex}_{file.filename}"
        original_output_path = ORIGINAL_NII_FOLDER / original_filename
        logger.info(f"Saving original image to {original_output_path}")
        if not cv2.imwrite(str(original_output_path), cv2.imdecode(nparr, cv2.IMREAD_COLOR)):
            logger.error(f"Failed to save original image: {original_output_path}")
            raise HTTPException(status_code=500, detail=f"Failed to save image: {original_output_path}")
        
        # Save the mask
        mask_filename = f"mask_{uuid.uuid4().hex}_{file.filename}"
        mask_output_path = MASK_IMAGES_FOLDER / mask_filename
        logger.info(f"Saving mask to {mask_output_path}")
        if not cv2.imwrite(str(mask_output_path), pred_mask_resized):
            logger.error(f"Failed to save prediction mask: {mask_output_path}")
            return JSONResponse(
                status_code=500,
                content={"success": False, "error": f"Failed to save prediction mask: {mask_output_path}"},
                headers={
                    "Access-Control-Allow-Origin": "http://localhost:3000",
                    "Access-Control-Allow-Credentials": "true",
                    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
                    "Access-Control-Allow-Headers": "Content-Type,Authorization"
                }
            )

        # Return absolute paths
        base_url = "http://localhost:7001"
        response_data = {
            "success": True,
            "original_path": f"{base_url}/static/original_nii/{original_filename}",
            "mask_path": f"{base_url}/static/mask_images/{mask_filename}"
        }
        logger.info(f"Returning response: {response_data}")
        return JSONResponse(content=response_data)

    except Exception as e:
        logger.error(f"Error processing image: {e}")
        return JSONResponse(
            status_code=500,
            content={"success": False, "error": f"Error processing image: {str(e)}"},
            headers={
                "Access-Control-Allow-Origin": "http://localhost:3000",
                "Access-Control-Allow-Credentials": "true",
                "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
                "Access-Control-Allow-Headers": "Content-Type,Authorization"
            }
        )

if __name__ == "__main__":
    import uvicorn
    logger.info("Starting server on port 7001")
    uvicorn.run(app, host="0.0.0.0", port=7001)