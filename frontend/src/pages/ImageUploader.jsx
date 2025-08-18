// import React, { useRef, useState } from 'react';
// import { Upload, Image as ImageIcon, X } from 'lucide-react';

// function ImageUploader({ onUpload, accept = '.npy', multiple = false }) {
//   const fileInputRef = useRef(null);
//   const [isDragActive, setIsDragActive] = useState(false);
//   const [isDragReject, setIsDragReject] = useState(false);

//   const getAllowedTypes = () => {
//     switch (accept) {
//       case '.npy':
//         return ['.npy'];
//       case 'video/*':
//         return ['.mp4', '.avi', '.mov'];
//       default:
//         return ['.jpeg', '.jpg', '.png', '.dicom'];
//     }
//   };

//   const allowedTypes = getAllowedTypes();

//   const isValidFileType = (file) => {
//     const fileExtension = file.name.split('.').pop().toLowerCase();
//     return allowedTypes.includes(`.${fileExtension}`);
//   };

//   const processFiles = (files) => {
//     const validFiles = Array.from(files).filter(isValidFileType);
//     if (validFiles.length > 0) {
//       setIsDragReject(false);
//       if (multiple) onUpload(validFiles);
//       else onUpload(validFiles[0]);
//     } else {
//       setIsDragReject(true);
//     }
//   };

//   const handleDrop = (e) => {
//     e.preventDefault();
//     setIsDragActive(false);
//     processFiles(e.dataTransfer.files);
//   };

//   const handleFileChange = (e) => processFiles(e.target.files);

//   const handleDrag = (e) => {
//     e.preventDefault();
//     setIsDragActive(e.type === 'dragenter');
//   };

//   return (
//     <div
//       className={`image-uploader-container ${isDragActive ? 'drag-active' : ''} ${
//         isDragReject ? 'drag-reject' : ''
//       }`}
//       onClick={() => fileInputRef.current.click()}
//       onDragEnter={handleDrag}
//       onDragLeave={handleDrag}
//       onDragOver={(e) => e.preventDefault()}
//       onDrop={handleDrop}
//     >
//       <input
//   type="file"
//   ref={fileInputRef}
//   onChange={handleFileChange}
//   accept="*/*"
//   multiple={multiple}
//   style={{ display: 'none' }}
// />


//       <div className="image-uploader-content">
//         {isDragReject ? (
//           <>
//             <X className="icon reject-icon" />
//             <p className="error-message">Invalid file type or size</p>
//           </>
//         ) : isDragActive ? (
//           <>
//             <Upload className="icon upload-icon" />
//             <p className="drag-message">Drop your files here</p>
//           </>
//         ) : (
//           <>
//             <ImageIcon className="icon image-icon" />
//             <div>
//               <p className="drag-message">Drag and drop your files here</p>
//               <p className="browse-message">
//                 or <span className="browse-link">click to browse</span>
//               </p>
//             </div>
//           </>
//         )}
//         <div className="file-info">
//           <p>
//             Supported formats:{' '}
//             {accept === '.npy'
//               ? 'NPY'
//               : accept === 'video/*'
//               ? 'MP4, AVI, MOV'
//               : 'JPEG, PNG, DICOM'}
//           </p>
//           <p>Maximum file size: 10MB</p>
//         </div>
//       </div>
//     </div>
//   );
// }

// export default ImageUploader;



















import React, { useCallback, useMemo } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, Image as ImageIcon, X } from 'lucide-react';

function ImageUploader({ onUpload, multiple = false }) {
  const onDrop = useCallback((acceptedFiles) => {
    console.log('Dropped files:', acceptedFiles);
    if (acceptedFiles.length > 0) {
      if (multiple) {
        onUpload(acceptedFiles);
      } else {
        onUpload(acceptedFiles[0]);
      }
    }
  }, [onUpload, multiple]);

  const {
    getRootProps,
    getInputProps,
    isDragActive,
    isDragReject,
  } = useDropzone({
    onDrop,
    accept: '.jpeg,.jpg,.png,.dicom,.npy,.mp4,.avi,.mov',
    multiple,
    maxSize: 10485760, // 10MB
  });

  return (
    <div
      {...getRootProps()}
      className={`image-uploader-container ${isDragActive ? 'drag-active' : ''} ${
        isDragReject ? 'drag-reject' : ''
      }`}
      style={{
        border: '2px dashed #ccc',
        padding: '20px',
        borderRadius: '10px',
        textAlign: 'center',
        backgroundColor: isDragReject ? '#ffefef' : isDragActive ? '#f0f9ff' : '#fafafa',
      }}
    >
      <input {...getInputProps()} />
      <div className="image-uploader-content">
        {isDragReject ? (
          <>
            <X size={40} className="icon reject-icon" />
            <p className="error-message" style={{ color: 'red' }}>Invalid file type or size</p>
          </>
        ) : isDragActive ? (
          <>
            <Upload size={40} className="icon upload-icon" />
            <p className="drag-message">Drop your files here</p>
          </>
        ) : (
          <>
            <ImageIcon size={40} className="icon image-icon" />
            <div>
              <p className="drag-message">Drag and drop your files here</p>
              <p className="browse-message">
                or <span className="browse-link" style={{ color: '#007bff', cursor: 'pointer' }}>click to browse</span>
              </p>
            </div>
          </>
        )}
        <div className="file-info" style={{ marginTop: '10px', fontSize: '14px' }}>
          <p>Supported formats: JPEG, PNG, DICOM, NPY, MP4, AVI, MOV</p>
          <p>Max file size: 10MB</p>
        </div>
      </div>
    </div>
  );
}

export default ImageUploader;