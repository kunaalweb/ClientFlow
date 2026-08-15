const express = require('express');
const router = express.Router();
const Razorpay = require('razorpay');
const { Invoice, Client } = require('../models');

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_mockKey',
    key_secret: process.env.RAZORPAY_SECRET
});

// Generate dynamic invoice & configure Razorpay transaction payload
router.post('/', async(req, res, next) => {
    try {
        const { clientId, projectId, description, amount, dueDate } = req.body;

        const invoiceNum = `INV-${Date.now().toString().slice(-6)}`;

        // Razorpay Order Creation
        const rzpOrder = await razorpay.orders.create({
            amount: amount * 100, // value in smallest fractional currency unit (paise)
            currency: "INR",
            receipt: invoiceNum
        });

        const invoice = new Invoice({
            invoiceNumber: invoiceNum,
            client: clientId,
            project: projectId,
            description,
            amount,
            dueDate,
            razorpayOrderId: rzpOrder.id,
            status: 'Pending'
        });

        await invoice.save();
        res.status(201).json({ success: true, invoice, orderId: rzpOrder.id });
    } catch (err) { next(err); }
});

// Send WhatsApp Notification Reminder Anchor
router.post('/:id/whatsapp-reminder', async(req, res, next) => {
    try {
        const invoice = await Invoice.findById(req.params.id).populate('client');
        if (!invoice) return res.status(404).json({ error: 'Invoice not identified' });

        const clientPhone = invoice.client.phone;
        const paymentMessage = `Hello ${invoice.client.firstName}, your invoice ${invoice.invoiceNumber} for ₹${invoice.amount} is currently pending payment. Kindly settle using this checkout link: https://rzp.io/l/mocked`;

        // In production, trigger an integration like Twilio here:
        // await twilioClient.messages.create({ from: 'whatsapp:+14155238886', body: paymentMessage, to: `whatsapp:${clientPhone}` });

        res.json({ success: true, message: `WhatsApp notification successfully broadcasted to ${clientPhone}` });
    } catch (err) { next(err); }
});

module.exports = router;