import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export const sendOtpEmail = async (to, otp) => {
  const mailOptions = {
    from: `"CampusConnect" <${process.env.EMAIL_USER}>`,
    to,
    subject: "Your CampusConnect verification code",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; padding: 20px; border: 1px solid #dce7e7; border-radius: 12px;">
        <h2 style="color: #12395b;">CampusConnect</h2>
        <p>You requested to verify your email address. Use the following OTP code:</p>
        <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #27a98b; text-align: center; padding: 20px; background: #f7faf9; border-radius: 8px;">
          ${otp}
        </div>
        <p style="color: #999; font-size: 11px; margin-top: 20px;">
  This is an automated message from CampusConnect. Please do not reply.
</p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};