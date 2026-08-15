const express = require('express');
const router = express.Router();
const multer = require('multer');
const { File } = require('../models');

// Configure storage configuration via Multer package memory pipelines
const storage = multer.memoryStorage();
const upload = multer({ storage: storage, limits: { fileSize: 100 * 1024 * 1024 } }); // 100MB bound cap

router.post('/upload', upload.single('file'), async(req, res, next) => {
    try {
        const { projectId } = req.body;
        if (!req.file) return res.status(400).json({ error: 'No data file provided.' });

        // In a production app, push the raw stream directly to AWS S3:
        // const s3Upload = await s3.upload({ Bucket: 'clientflow', Key: `${Date.now()}-${req.file.originalname}`, Body: req.file.buffer }).promise();
        const mockS3Url = `https://s3.ap-south-1.amazonaws.com/clientflow-storage/${Date.now()}-${req.file.originalname}`;

        const fileSizeString = `${(req.file.size / (1024 * 1024)).toFixed(1)} MB`;

        const fileRecord = new File({
            name: req.file.originalname,
            size: fileSizeString,
            mimeType: req.file.mimetype,
            s3Url: mockS3Url,
            project: projectId
        });

        await fileRecord.save();
        res.status(201).json({ success: true, file: fileRecord });
    } catch (err) { next(err); }
});

router.get('/', async(req, res, next) => {
    try {
        const files = await File.find().populate('project').sort({ uploadedAt: -1 });
        res.json(files);
    } catch (err) { next(err); }
});

module.exports = router;