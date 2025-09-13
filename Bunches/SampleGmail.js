import nodemailer from "nodemailer";

// 1️⃣ Create transporter
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "syedjunaith143@gmail.com", // your Gmail
    pass: "jnag byna hknr vgru" // Gmail App Password
  }
});

// 2️⃣ Email options
const mailOptions = {
  from: '"Syed Junaith" <syedjunaith143@gmail.com>',
  to: "syedjunaith455@gmail.com",
  subject: "Test Email from Node.js",
  text: "Hello! This is a test email sent using Nodemailer.",
  html: "<h2>Hello!</h2><p>This is a test email sent using Nodemailer.</p>"
};

// 3️⃣ Send email
transporter.sendMail(mailOptions, (error, info) => {
  if (error) {
    console.error("Error sending email:", error);
  } else {
    console.log("Email sent successfully:", info.response);
  }
});
