const cloudinary = require('../config/cloudinaryConfig');

const MAX_FILE_SIZE_MB = 20; // 20 MB max file size
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

const ALLOWED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];
const ALLOWED_VIDEO_EXTENSIONS = ['mp4', 'mov', 'webm'];
const ALLOWED_DOCUMENT_EXTENSIONS = ['jpg', 'jpeg', 'png', 'pdf'];

// Get file extension from mimetype
const getExtensionFromMimetype = (mimetype) => {
    const mimeToExt = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
        'video/mp4': 'mp4',
        'video/quicktime': 'mov',
        'video/webm': 'webm',
        'application/pdf': 'pdf'
    };
    return mimeToExt[mimetype] || '';
};

// Validate image file
const validateImageFile = (file) => {
    if (!file) return { valid: false, error: 'No file provided' };
    if (file.size > MAX_FILE_SIZE_BYTES) {
        return { valid: false, error: `File size must not exceed ${MAX_FILE_SIZE_MB}MB` };
    }
    
    const ext = getExtensionFromMimetype(file.mimetype);
    if (!ALLOWED_IMAGE_EXTENSIONS.includes(ext)) {
        return { 
            valid: false, 
            error: `Invalid image format. Allowed: ${ALLOWED_IMAGE_EXTENSIONS.join(', ')}` 
        };
    }
    
    return { valid: true };
};

// Validate video file
const validateVideoFile = (file) => {
    if (!file) return { valid: false, error: 'No file provided' };
    if (file.size > MAX_FILE_SIZE_BYTES) {
        return { valid: false, error: `File size must not exceed ${MAX_FILE_SIZE_MB}MB` };
    }
    
    const ext = getExtensionFromMimetype(file.mimetype);
    if (!ALLOWED_VIDEO_EXTENSIONS.includes(ext)) {
        return { 
            valid: false, 
            error: `Invalid video format. Allowed: ${ALLOWED_VIDEO_EXTENSIONS.join(', ')}` 
        };
    }
    
    return { valid: true };
};

// Validate document file (for qualifications/certificates)
const validateDocumentFile = (file) => {
    if (!file) return { valid: false, error: 'No file provided' };
    if (file.size > MAX_FILE_SIZE_BYTES) {
        return { valid: false, error: `File size must not exceed ${MAX_FILE_SIZE_MB}MB` };
    }
    
    const ext = getExtensionFromMimetype(file.mimetype);
    if (!ALLOWED_DOCUMENT_EXTENSIONS.includes(ext)) {
        return { 
            valid: false, 
            error: `Invalid document format. Allowed: ${ALLOWED_DOCUMENT_EXTENSIONS.join(', ')}` 
        };
    }
    
    return { valid: true };
};

// Upload image to Cloudinary
const uploadImage = async (file, folder = 'property-maintenance/requests') => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: folder,
                resource_type: 'auto',
                quality: 'auto',
                fetch_format: 'auto'
            },
            (error, result) => {
                if (error) {
                    reject(new Error(`Cloudinary upload failed: ${error.message}`));
                } else {
                    resolve({
                        url: result.secure_url,
                        publicId: result.public_id,
                        resourceType: result.resource_type,
                        originalName: file.originalname,
                        uploadedAt: new Date()
                    });
                }
            }
        );
        
        uploadStream.end(file.buffer);
    });
};

// Upload video to Cloudinary
const uploadVideo = async (file, folder = 'property-maintenance/work-orders/completion') => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: folder,
                resource_type: 'video',
                quality: 'auto'
            },
            (error, result) => {
                if (error) {
                    reject(new Error(`Cloudinary upload failed: ${error.message}`));
                } else {
                    resolve({
                        url: result.secure_url,
                        publicId: result.public_id,
                        resourceType: result.resource_type,
                        originalName: file.originalname,
                        uploadedAt: new Date()
                    });
                }
            }
        );
        
        uploadStream.end(file.buffer);
    });
};

// Upload document (for qualifications/certificates)
const uploadDocument = async (file, folder = 'property-maintenance/technicians/qualifications') => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: folder,
                resource_type: 'raw'
            },
            (error, result) => {
                if (error) {
                    reject(new Error(`Cloudinary upload failed: ${error.message}`));
                } else {
                    resolve({
                        url: result.secure_url,
                        publicId: result.public_id,
                        resourceType: result.resource_type,
                        originalName: file.originalname,
                        uploadedAt: new Date()
                    });
                }
            }
        );
        
        uploadStream.end(file.buffer);
    });
};

// Upload profile photo to Cloudinary
const uploadProfilePhoto = async (file, folder = 'property-maintenance/technicians/profile') => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: folder,
                resource_type: 'auto',
                quality: 'auto',
                fetch_format: 'auto',
                gravity: 'face',
                crop: 'thumb',
                width: 200,
                height: 200
            },
            (error, result) => {
                if (error) {
                    reject(new Error(`Cloudinary upload failed: ${error.message}`));
                } else {
                    resolve({
                        url: result.secure_url,
                        publicId: result.public_id,
                        resourceType: result.resource_type,
                        originalName: file.originalname,
                        uploadedAt: new Date()
                    });
                }
            }
        );
        
        uploadStream.end(file.buffer);
    });
};

// Delete file from Cloudinary
const deleteFile = async (publicId) => {
    try {
        await cloudinary.uploader.destroy(publicId);
        return { success: true };
    } catch (error) {
        console.error('Error deleting from Cloudinary:', error);
        return { success: false, error: error.message };
    }
};

module.exports = {
    validateImageFile,
    validateVideoFile,
    validateDocumentFile,
    uploadImage,
    uploadVideo,
    uploadDocument,
    uploadProfilePhoto,
    deleteFile,
    getExtensionFromMimetype,
    MAX_FILE_SIZE_MB
};
