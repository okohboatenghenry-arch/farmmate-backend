const EMAIL_REGEX = /^[\w.\-+]+@[\w-]+\.[\w.-]+$/;

function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_REGEX.test(email.trim());
}

function isValidPassword(password) {
  return typeof password === 'string' && password.length >= 6;
}

module.exports = { isValidEmail, isValidPassword };
