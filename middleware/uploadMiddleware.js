const multer = require('multer');

// Use memory storage to avoid saving files to disk
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
    // Accept all file types here - validation happens in controllers
    cb(null, true);
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 20 * 1024 * 1024 // 20 MB limit
    }
});

module.exports = upload;
