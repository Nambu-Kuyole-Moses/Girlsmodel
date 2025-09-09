const path = require('path');
const fs = require('fs');
const ErrorResponse = require('../utils/errorResponse');

// Create uploads directory if it doesn't exist
const uploadDir = process.env.FILE_UPLOAD_PATH || path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// File upload handler
const fileUpload = (fieldName, allowedFileTypes, maxFileSize = 1, fileCount = 1) => {
  return (req, res, next) => {
    try {
      if (!req.files) {
        return next(new ErrorResponse(`Please upload a file`, 400));
      }

      const files = Array.isArray(req.files[fieldName])
        ? req.files[fieldName]
        : [req.files[fieldName]];

      // Check if file count exceeds the limit
      if (files.length > fileCount) {
        return next(
          new ErrorResponse(
            `Please upload no more than ${fileCount} file(s) at once`,
            400
          )
        );
      }

      // Process each file
      const uploadedFiles = [];
      const errors = [];

      files.forEach((file) => {
        // Check file type
        if (!allowedFileTypes.includes(file.mimetype)) {
          errors.push(
            `File ${file.name} is not a valid file type. Please upload ${allowedFileTypes.join(
              ', '
            )}`
          );
          return;
        }

        // Check file size (in MB)
        const maxSize = maxFileSize * 1024 * 1024; // Convert MB to bytes
        if (file.size > maxSize) {
          errors.push(
            `File ${file.name} is too large. Maximum size is ${maxFileSize}MB`
          );
          return;
        }

        // Create custom filename
        const fileExt = path.extname(file.name).toLowerCase();
        const fileName = `${file.md5}-${Date.now()}${fileExt}`;
        
        // Create directory if it doesn't exist
        const fileDir = path.join(uploadDir, fieldName);
        if (!fs.existsSync(fileDir)) {
          fs.mkdirSync(fileDir, { recursive: true });
        }

        // Move file to uploads directory
        const filePath = path.join(fileDir, fileName);
        file.mv(filePath, async (err) => {
          if (err) {
            console.error(err);
            errors.push(`Error uploading ${file.name}`);
          } else {
            uploadedFiles.push({
              fileName: file.name,
              filePath: `/uploads/${fieldName}/${fileName}`,
              fileType: file.mimetype,
              fileSize: file.size,
            });
          }
        });
      });

      if (errors.length > 0) {
        // Clean up uploaded files if there were errors
        uploadedFiles.forEach((file) => {
          const filePath = path.join(process.cwd(), 'public', file.filePath);
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        });
        return next(new ErrorResponse(errors.join(', '), 400));
      }

      // Attach files to request object
      req.uploadedFiles = uploadedFiles;
      next();
    } catch (err) {
      next(err);
    }
  };
};

// Image upload handler
const imageUpload = (fieldName, maxCount = 1) => {
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'image/svg+xml',
  ];
  return fileUpload(fieldName, allowedTypes, 5, maxCount);
};

// Document upload handler
const documentUpload = (fieldName, maxCount = 1) => {
  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'application/rtf',
  ];
  return fileUpload(fieldName, allowedTypes, 10, maxCount);
};

// Delete file helper
const deleteFile = (filePath) => {
  const fullPath = path.join(process.cwd(), 'public', filePath);
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
    return true;
  }
  return false;
};

module.exports = {
  fileUpload,
  imageUpload,
  documentUpload,
  deleteFile,
};
