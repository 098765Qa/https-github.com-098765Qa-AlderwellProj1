// DEV MODE: Disable all real email sending
module.exports = async function sendEmail(to, subject, text) {
  console.log("📨 Email sending disabled (DEV MODE)");
  console.log("To:", to);
  console.log("Subject:", subject);
  console.log("Message:", text);
};