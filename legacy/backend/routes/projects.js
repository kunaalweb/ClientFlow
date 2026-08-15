const express = require('express');
const router = express.Router();
const { Project } = require('../models');

// Create new project pipeline 
router.post('/', async(req, res, next) => {
    try {
        const { name, client, startDate, deadline, totalValue, milestones } = req.body;

        // Process milestones text input split by newlines if raw text passes from client side forms
        const processedMilestones = Array.isArray(milestones) ?
            milestones :
            milestones.split('\n').map(m => ({ label: m.trim(), percentage: 0, isDone: false }));

        const project = new Project({
            name,
            client,
            startDate,
            deadline,
            totalValue,
            milestones: processedMilestones
        });

        await project.save();
        res.status(201).json({ success: true, project });
    } catch (err) { next(err); }
});

// Update particular project milestone parameters or lifecycle stage
router.patch('/:id/milestone', async(req, res, next) => {
    try {
        const { milestoneId, percentage, isDone } = req.body;
        const project = await Project.findOneAndUpdate({ _id: req.params.id, "milestones._id": milestoneId }, {
            $set: {
                "milestones.$.percentage": percentage,
                "milestones.$.isDone": isDone
            }
        }, { new: true });
        res.json({ success: true, project });
    } catch (err) { next(err); }
});

module.exports = router;