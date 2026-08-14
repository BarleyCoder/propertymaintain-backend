const nodemailer = require('nodemailer');

const buildTransporter = () => {
    const { EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASSWORD } = process.env;

    if (!EMAIL_HOST || !EMAIL_PORT || !EMAIL_USER || !EMAIL_PASSWORD) {
        return null;
    }

    return nodemailer.createTransport({
        host: EMAIL_HOST,
        port: Number(EMAIL_PORT),
        secure: Number(EMAIL_PORT) === 465,
        auth: {
            user: EMAIL_USER,
            pass: EMAIL_PASSWORD
        }
    });
};

const sendMail = async ({ to, subject, html, text }) => {
    const transporter = buildTransporter();

    if (!transporter) {
        console.warn('Email service is not configured. Skipping email send.');
        return false;
    }

    const from = process.env.EMAIL_FROM || process.env.EMAIL_USER;

    await transporter.sendMail({
        from,
        to,
        subject,
        html,
        text
    });

    return true;
};

const sendVerificationEmail = async (user, token) => {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const verificationUrl = `${frontendUrl}/verify-email?token=${token}`;

    return sendMail({
        to: user.email,
        subject: 'Verify your email address',
        text: `Hello ${user.full_name || 'there'},\n\nPlease verify your email by visiting: ${verificationUrl}`,
        html: `
            <div style="font-family: Arial, sans-serif; line-height: 1.6;">
                <h2>Verify your email address</h2>
                <p>Hello ${user.full_name || 'there'},</p>
                <p>Thank you for registering with PropMaintain. Please verify your email address by clicking the button below.</p>
                <p>
                    <a href="${verificationUrl}" style="display:inline-block;padding:12px 20px;background:#005bbf;color:#fff;text-decoration:none;border-radius:6px;">Verify My Email</a>
                </p>
                <p>If the button does not work, copy and paste this link into your browser:</p>
                <p>${verificationUrl}</p>
            </div>
        `
    });
};

const sendWelcomeEmail = async (user) => {
    return sendMail({
        to: user.email,
        subject: 'Welcome to Property Maintenance Management System',
        text: `Hello ${user.full_name || 'there'},\n\nYour email address has been successfully verified. Your Property Maintenance Management System account is now ready to use.\n\nThank you for joining us.`,
        html: `
            <div style="font-family: Arial, sans-serif; line-height: 1.6;">
                <h2>Welcome to Property Maintenance Management System</h2>
                <p>Hello ${user.full_name || 'there'},</p>
                <p>Your email address has been successfully verified.</p>
                <p>Your Property Maintenance Management System account is now ready to use.</p>
                <p>Thank you for joining us.</p>
            </div>
        `
    });
};

module.exports = {
    sendVerificationEmail,
    sendWelcomeEmail
};
