require('dotenv').config();

const express    = require('express');
const cors       = require('cors');
const path       = require('path');
const multer     = require('multer');
const fs         = require('fs');
const nodemailer = require('nodemailer');

const connectDB               = require('./backend/db/connection');
const { Enquiry, Application, Job } = require('./backend/db/models');
const { PRODUCTS, INDUSTRIES, PROJECTS } = require('./products-data');

const app         = express();
const PORT        = process.env.PORT || 5000;
const SALES_EMAIL = process.env.NOTIFY_EMAIL || 'sales@chroma-ator.com';
let mailTransporter;

// ── Mail ────────────────────────────────────────────────────────────────────
function getMailTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host) throw new Error('SMTP_HOST is not configured.');
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid SMTP_PORT.');
  if (Boolean(user) !== Boolean(pass)) throw new Error('SMTP_USER and SMTP_PASS must both be set or both omitted.');
  if (!mailTransporter) {
    mailTransporter = nodemailer.createTransport({
      host, port,
      secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE.toLowerCase() === 'true' : port === 465,
      ...(user && pass ? { auth: { user, pass } } : {})
    });
  }
  return mailTransporter;
}

async function notifySales({ id, subject, replyTo, text, attachments = [] }) {
  try {
    const transporter = getMailTransporter();
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER || SALES_EMAIL,
      to: SALES_EMAIL, replyTo, subject, text, attachments
    });
    return true;
  } catch (err) {
    console.error(`Email notification failed for ${id}:`, err.message);
    return false;
  }
}

// ── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename:    (req, file, cb) => {
      const ext = path.extname(file.originalname);
      cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024 }  // 5 MB max
});

app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(uploadDir));

// ── Products (static data) ───────────────────────────────────────────────────
app.get('/api/products', (req, res) => res.json({ success: true, count: PRODUCTS.length, data: PRODUCTS }));
app.get('/api/products/:slug', (req, res) => {
  const prod = PRODUCTS.find(p => p.slug === req.params.slug);
  if (!prod) return res.status(404).json({ success: false, message: 'Product not found' });
  res.json({ success: true, data: prod });
});
app.get('/api/industries', (req, res) => res.json({ success: true, data: INDUSTRIES }));
app.get('/api/projects',   (req, res) => res.json({ success: true, data: PROJECTS }));

// ── Enquiries ────────────────────────────────────────────────────────────────
app.post('/api/enquiries', async (req, res) => {
  try {
    const { name, company, email, phone, city, product, capacity, fuel, message, type = 'quote' } = req.body;
    if (!name || !email || !phone) {
      return res.status(400).json({ success: false, message: 'Name, email and phone are required.' });
    }

    const doc = await Enquiry.create({
      name, email, phone,
      company:  company  || 'Not specified',
      city:     city     || 'Not specified',
      product:  product  || 'General Enquiry',
      capacity: capacity || 'Not specified',
      fuel:     fuel     || 'Any gaseous fuel',
      type, message: message || '', status: 'new'
    });

    const typeLabel = { contact:'contact enquiry', distributor:'distributor enquiry', international:'international enquiry' }[type] || 'sales request';
    const notificationSent = await notifySales({
      id: doc._id.toString(),
      subject: `New ${typeLabel} [${doc._id}]`,
      replyTo: email,
      text: [
        `Type: ${type}`, `Ref: ${doc._id}`,
        `Name: ${name}`, `Company: ${company}`, `Email: ${email}`, `Phone: ${phone}`,
        `City: ${city}`, `Product: ${product}`, `Capacity: ${capacity}`, `Fuel: ${fuel}`,
        '', 'Message:', message || '(none)'
      ].join('\n')
    });

    res.status(201).json({
      success: true,
      message: 'Your enquiry has been received. Our team will contact you shortly.',
      enquiryId: doc._id, notificationSent
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to record enquiry.', error: err.message });
  }
});

// ── Jobs ─────────────────────────────────────────────────────────────────────
app.get('/api/jobs', async (req, res) => {
  try {
    const jobs = await Job.find({ status: 'open' }).sort({ createdAt: -1 });
    res.json({ success: true, count: jobs.length, data: jobs });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch jobs.', error: err.message });
  }
});

// ── Applications ──────────────────────────────────────────────────────────────
app.post('/api/applications', upload.single('resume'), async (req, res) => {
  try {
    const { jobId, jobTitle, fullName, email, phone, experience, currentCompany, coverNote } = req.body;
    if (!fullName || !email || !phone) {
      return res.status(400).json({ success: false, message: 'Full name, email and phone are required.' });
    }

    const doc = await Application.create({
      jobId:   jobId   || 'general',
      jobTitle: jobTitle || 'General Technical Application',
      name: fullName, email, phone,
      experience:     experience     || 'Not specified',
      currentCompany: currentCompany || 'Not specified',
      coverNote: coverNote || '',
      resumeFilename:     req.file ? req.file.filename     : null,
      resumeOriginalName: req.file ? req.file.originalname : null,
      status: 'applied'
    });

    const notificationSent = await notifySales({
      id: doc._id.toString(),
      subject: `New job application: ${doc.jobTitle} [${doc._id}]`,
      replyTo: email,
      text: [
        `Ref: ${doc._id}`, `Position: ${doc.jobTitle}`,
        `Name: ${fullName}`, `Email: ${email}`, `Phone: ${phone}`,
        `Experience: ${experience}`, `Current company: ${currentCompany}`,
        '', 'Cover note:', coverNote || '(none)',
        `Resume: ${req.file ? req.file.originalname : 'Not attached'}`
      ].join('\n'),
      attachments: req.file ? [{ filename: req.file.originalname, path: req.file.path }] : []
    });

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully.',
      applicationId: doc._id, notificationSent
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to submit application.', error: err.message });
  }
});

// ── 404 & SPA fallback ────────────────────────────────────────────────────────
app.use('/api', (req, res) => res.status(404).json({ success: false, message: 'API endpoint not found.' }));
app.use((req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

// ── Boot ──────────────────────────────────────────────────────────────────────
(async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log('\n  ╔══════════════════════════════════════════════╗');
    console.log(`  ║  CHROMA-ATOR PUBLIC WEBSITE                  ║`);
    console.log(`  ║  http://localhost:${PORT}                       ║`);
    console.log('  ║  Admin panel: npm run start:admin (port 5001)║');
    console.log('  ╚══════════════════════════════════════════════╝\n');
  });
})();
