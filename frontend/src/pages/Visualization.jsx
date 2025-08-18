import React, { useState } from 'react';
import axios from 'axios';
import "../styles/visualization.css";

const Visualization = () => {
    const [selectedFile, setSelectedFile] = useState(null);
    const [dragActive, setDragActive] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState(null);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [processingStatus, setProcessingStatus] = useState('');

    const uploadNiiFile = async (file) => {
        const formData = new FormData();
        formData.append('file', file);

        try {
            setProcessingStatus('Uploading NIfTI file...');
            const response = await axios.post('http://localhost:7001/api/upload_nii', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
                withCredentials: true, // Match backend allow_credentials=True
                onUploadProgress: (progressEvent) => {
                    const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                    setUploadProgress(percentCompleted);
                }
            });
            setProcessingStatus('Upload complete!');
            return response.data;
        } catch (error) {
            console.error("Upload error:", error);
            throw new Error(error.response?.data?.error || error.response?.data?.detail || 'Failed to upload NIfTI file');
        }
    };

    const uploadImage = async (file, modelType) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('model_type', modelType);

        try {
            setProcessingStatus('Uploading image...');
            const response = await axios.post('http://localhost:7001/api/upload_image', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
                withCredentials: true, // Match backend allow_credentials=True
                onUploadProgress: (progressEvent) => {
                    const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                    setUploadProgress(percentCompleted);
                }
            });
            setProcessingStatus('Upload complete!');
            return response.data;
        } catch (error) {
            console.error("Upload error:", error);
            throw new Error(error.response?.data?.error || error.response?.data?.detail || 'Failed to upload image');
        }
    };

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setSelectedFile(e.target.files[0]);
            setUploadError(null);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            setSelectedFile(e.dataTransfer.files[0]);
            setUploadError(null);
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        setDragActive(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setDragActive(false);
    };

    const handleUpload = async () => {
        if (!selectedFile) {
            setUploadError('No file selected.');
            return;
        }

        setUploading(true);
        setUploadError(null);
        setUploadProgress(0);
        setProcessingStatus('Starting processing...');

        try {
            let response;
            const filename = selectedFile.name.toLowerCase();
            if (filename.endsWith('.nii') || filename.endsWith('.nii.gz')) {
                setProcessingStatus('Processing NIfTI file...');
                response = await uploadNiiFile(selectedFile);
            } else {
                setProcessingStatus('Processing image...');
                response = await uploadImage(selectedFile, 'lung');
            }

            console.log("Upload response:", response);

            if (response && response.success) {
                setProcessingStatus('Processing complete! Redirecting to viewer...');
                
                const originalPath = response.original_path || response.mask_path || '';
                const predictedPath = response.predicted_path || '';
                
                // Extract path relative to /static/
                const originalParam = originalPath.replace(/^http:\/\/localhost:7001\/static\//, '');
                const predictedParam = predictedPath.replace(/^http:\/\/localhost:7001\/static\//, '');
                
                const viewerUrl = `http://localhost:7001/viewer?original=${encodeURIComponent(originalParam)}&predicted=${encodeURIComponent(predictedParam)}`;
                
                console.log("Redirecting to:", viewerUrl);
                
                setTimeout(() => {
                    window.location.href = viewerUrl;
                }, 1000);
            } else {
                setProcessingStatus('');
                setUploadError(response?.error || 'Upload failed');
            }
        } catch (error) {
            console.error("Upload handler error:", error);
            setProcessingStatus('');
            setUploadError(error.message || 'Upload error');
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="visualization-container">
            <header className="visualization-header">
                <h1>3D Diagnosis Viewer</h1>
                <p>Visualize and interact with 3D medical imaging data.</p>
            </header>

            <main className="visualization-main">
                <div
                    className={`upload-area ${dragActive ? 'active' : ''}`}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                >
                    <input
                        type="file"
                        accept=".nii,.nii.gz,image/*"
                        hidden
                        id="fileUpload"
                        onChange={handleFileChange}
                    />
                    <label htmlFor="fileUpload" className="browse-button">
                        {uploading ? 'Uploading...' : 'Drag & drop or Browse files'}
                    </label>
                    {selectedFile && <p>Selected: {selectedFile.name}</p>}
                    {uploadError && <p className="error-message">{uploadError}</p>}
                    
                    {uploading && (
                        <div className="progress-container">
                            <div className="progress-bar" style={{ width: `${uploadProgress}%` }}></div>
                            <p>{uploadProgress}% uploaded</p>
                        </div>
                    )}
                </div>

                <button
                    className="predict-button"
                    onClick={handleUpload}
                    disabled={uploading || !selectedFile}
                >
                    {(selectedFile?.name.endsWith('.nii') || selectedFile?.name.endsWith('.nii.gz'))
                        ? 'Predict & Visualize'
                        : 'Upload Image'}
                </button>

                {processingStatus && <p className="processing-status">{processingStatus}</p>}
            </main>
        </div>
    );
};

export default Visualization;