const express = require('express');
const router = express.Router();
const { Client } = require('../models');

// Add new client relationship record
router.post('/', async(req, res, next) => {
    try {
        const { firstName, lastName, email, businessName, phone, note } = req.body;
        const newClient = new Client({ firstName, lastName, email, businessName, phone, note });
        await newClient.save();
        res.status(201).json({ success: true, client: newClient });
    } catch (err) { next(err); }
});

// Get all clients list
router.get('/', async(req, res, next) => {
    try {
        const clients = await Client.find().sort({ createdAt: -1 });
        res.json(clients);
    } catch (err) { next(err); }
});

module.exports = router;