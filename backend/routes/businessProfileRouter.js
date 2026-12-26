import express from 'express';
import multer from 'multer';
import path from 'path'
import fs from 'fs'

import { requireAuth } from '../middleware/requireAuth.js';
import { createBusinessProfile, getMyBusinessProfile, updateBusinessProfile } from '../controllers/businessProfileController.js';

const businessProfileRouter = express.Router();

businessProfileRouter.use(requireAuth);


// multer setup
const uploadsDir = path.join(process.cwd(), "uploads");
fs.mkdirSync(uploadsDir, { recursive: true }); // FIX: create the folder if it is missing

const storage = multer.diskStorage({
    destination: (req, file, cb) =>{
        cb(null, uploadsDir);
    },
    filename:(req, file, cb)=>{
       const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
       const ext = path.extname(file.originalname);
       cb(null, `business-${unique}${ext}`);
    },
    
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB, same as the text on the upload box
});

// FIX: accept the field names the website really sends (logo, stamp, signature)
// and keep the old names too, so nothing else breaks.
const uploadFields = upload.fields([
    { name: "logo", maxCount: 1 },
    { name: "stamp", maxCount: 1 },
    { name: "signature", maxCount: 1 },
    { name: "logoName", maxCount: 1 },
    { name: "stampName", maxCount: 1 },
    { name: "signatureNameMeta", maxCount: 1 },
]);

// create
businessProfileRouter.post(
    "/",
    uploadFields,
    createBusinessProfile
);

// to update
businessProfileRouter.put(
    "/:id",
    uploadFields,
    updateBusinessProfile
);

businessProfileRouter.get("/me", getMyBusinessProfile);

// FIX: upload errors come back as readable JSON
businessProfileRouter.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        const message =
            err.code === "LIMIT_FILE_SIZE"
                ? "File is too large. Maximum size is 5MB."
                : `Upload error: ${err.message}`;
        return res.status(400).json({ success: false, message });
    }
    return next(err);
});

export default businessProfileRouter;