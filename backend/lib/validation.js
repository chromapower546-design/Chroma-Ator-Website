/**
 * Shared input validation and normalisation helpers.
 */

const ENQUIRY_TYPES = new Set(['quote', 'contact', 'distributor', 'international', 'service']);
const ENQUIRY_STATUSES = new Set(['new', 'quoted', 'closed']);
const APPLICATION_STATUSES = new Set(['applied', 'reviewed', 'rejected']);
const JOB_STATUSES = new Set(['open', 'closed']);

function cleanString(value, maxLength = 255) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\0/g, '')
    .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

function oneLine(value, maxLength = 200) {
  return cleanString(value, maxLength).replace(/[\r\n]+/g, ' ');
}

function isEmail(value) {
  return typeof value === 'string'
    && value.length <= 254
    && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)
    && !/[\r\n]/.test(value);
}

function isPhone(value) {
  return typeof value === 'string'
    && value.length >= 6
    && value.length <= 30
    && /^[0-9+()\-.\s]+$/.test(value);
}

function isObjectId(value) {
  return typeof value === 'string' && /^[a-f0-9]{24}$/i.test(value);
}

module.exports = {
  ENQUIRY_TYPES,
  ENQUIRY_STATUSES,
  APPLICATION_STATUSES,
  JOB_STATUSES,
  cleanString,
  oneLine,
  isEmail,
  isPhone,
  isObjectId,
};
